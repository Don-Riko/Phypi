/**
 * Math Notation Dictionary
 *
 * Normalizes alternative/accessible mathematical notations into the
 * canonical form understood by the Lexer. This makes the engine
 * friendly to keyboards and users who can't type special symbols.
 *
 * Design: a scalable list of rules applied in order. Each rule is a
 * regex-based or function-based transformation. Add new entries to
 * NOTATION_RULES to support more notations in the future.
 */

/**
 * A single normalization rule.
 * - pattern: regex to match the alternative notation
 * - replacement: string (with $1, $2 groups) or a function
 * - description: what it does (for documentation/debugging)
 */
export interface NotationRule {
  id: string;
  description: string;
  pattern: RegExp;
  replacement: string | ((substring: string, ...args: string[]) => string);
}

/**
 * The notation dictionary. Rules are applied top to bottom.
 *
 * IMPORTANT: order matters. Multi-character operators (like **) must
 * be normalized before single-character ambiguities are resolved.
 */
export const NOTATION_RULES: NotationRule[] = [
  {
    id: 'double_star_power',
    description: 'Convert ** to ^ (2**n → 2^n)',
    pattern: /\*\*/g,
    replacement: '^',
  },
  {
    id: 'caret_alt',
    description: 'Normalize unicode caret variants to ^',
    pattern: /[\u02C4\u2038\uFF3E]/g, // modifier/small/fullwidth carets
    replacement: '^',
  },
  {
    id: 'unicode_multiply',
    description: 'Convert × (multiplication sign) to *',
    pattern: /[\u00D7\u2715\u2716]/g,
    replacement: '*',
  },
  {
    id: 'unicode_divide',
    description: 'Convert ÷ (division sign) to /',
    pattern: /[\u00F7\u2215]/g,
    replacement: '/',
  },
  {
    id: 'unicode_minus',
    description: 'Convert unicode minus/dashes to -',
    pattern: /[\u2212\u2013\u2014]/g,
    replacement: '-',
  },
  {
    id: 'superscript_digits',
    description: 'Convert superscript exponents (x² → x^2)',
    pattern: /([a-zA-Z0-9)])([\u00B2\u00B3\u00B9\u2070-\u2079]+)/g,
    replacement: (_m: string, base: string, sup: string) => {
      const map: Record<string, string> = {
        '\u2070': '0', '\u00B9': '1', '\u00B2': '2', '\u00B3': '3',
        '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7',
        '\u2078': '8', '\u2079': '9',
      };
      const digits = [...sup].map(c => map[c] ?? '').join('');
      return `${base}^${digits}`;
    },
  },
  {
    id: 'sqrt_symbol',
    description: 'Convert √x and √(...) to sqrt(...)',
    pattern: /\u221A\s*(\([^)]*\)|[a-zA-Z0-9.]+)/g,
    replacement: (_m: string, arg: string) => {
      const inner = arg.startsWith('(') ? arg.slice(1, -1) : arg;
      return `sqrt(${inner})`;
    },
  },
];

/**
 * Result of normalization, including what transformations were applied.
 */
export interface NormalizationResult {
  normalized: string;
  applied: string[]; // rule ids that fired
}

/**
 * Normalize an input expression using the notation dictionary.
 *
 * @param input Raw user input
 * @returns Normalized expression + list of applied rule ids
 */
export function normalizeNotation(input: string): NormalizationResult {
  let result = input;
  const applied: string[] = [];

  for (const rule of NOTATION_RULES) {
    const before = result;
    result = result.replace(
      rule.pattern,
      rule.replacement as string & ((substring: string, ...args: string[]) => string)
    );
    if (result !== before) {
      applied.push(rule.id);
    }
  }

  // Post-pass: insert implicit multiplication operators
  result = insertImplicitMultiplication(result);

  return { normalized: result, applied };
}

/**
 * Insert explicit '*' where multiplication is implied.
 *
 * Handles:
 * - Number followed by variable/paren:  3x → 3*x,  2(x+1) → 2*(x+1)
 * - Variable followed by variable:       xx → x*x  (repeated: xxx → x*x*x)
 * - Paren followed by paren/var/number:  (x)(y) → (x)*(y), (x)2 → (x)*2
 * - Variable followed by paren:          x(y) → x*(y)
 *
 * Note: function names (sin, cos, etc.) are preserved — we don't split
 * multi-letter identifiers that match known functions.
 */
const KNOWN_FUNCTIONS = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'log']);

export function insertImplicitMultiplication(input: string): string {
  // First, protect function names by tokenizing letters into runs
  // and only splitting variable runs (not function names).
  let out = '';
  let i = 0;

  while (i < input.length) {
    const char = input[i];
    out += char;

    if (i + 1 >= input.length) {
      i++;
      continue;
    }
    const next = input[i + 1];

    // Determine if we need a '*' between char and next
    const needsMul = shouldInsertMultiply(input, i, char, next);
    if (needsMul) {
      out += '*';
    }
    i++;
  }

  // Second pass: split multi-letter variable runs into products
  // (but keep function names intact when followed by '(')
  out = splitVariableRuns(out);

  return out;
}

/**
 * Decide whether to insert '*' between current char and next char.
 */
function shouldInsertMultiply(
  full: string,
  index: number,
  char: string,
  next: string
): boolean {
  const isDigit = (c: string) => c >= '0' && c <= '9';
  const isLetter = (c: string) => /[a-zA-Z]/.test(c);
  const isCloseParen = (c: string) => c === ')';
  const isOpenParen = (c: string) => c === '(';

  // number → letter:  3x, but NOT part of a function call following
  if (isDigit(char) && isLetter(next)) return true;
  // number → open paren:  2(
  if (isDigit(char) && isOpenParen(next)) return true;
  // close paren → number/letter/open paren:  )2, )x, )(
  if (isCloseParen(char) && (isDigit(next) || isLetter(next) || isOpenParen(next))) return true;
  // letter → open paren: x( — but only if the letter run is NOT a function name
  if (isLetter(char) && isOpenParen(next)) {
    if (!endsWithFunctionName(full, index)) return true;
  }
  // letter → number: x2 → x*2
  if (isLetter(char) && isDigit(next)) {
    if (!isInsideFunctionName(full, index)) return true;
  }

  return false;
}

/**
 * Check if the letter run ending at `index` forms a known function name.
 */
function endsWithFunctionName(full: string, index: number): boolean {
  let start = index;
  while (start >= 0 && /[a-zA-Z]/.test(full[start])) start--;
  const word = full.slice(start + 1, index + 1);
  return KNOWN_FUNCTIONS.has(word);
}

/**
 * Check if position `index` is within a multi-letter function name.
 */
function isInsideFunctionName(full: string, index: number): boolean {
  let start = index;
  while (start >= 0 && /[a-zA-Z]/.test(full[start])) start--;
  let end = index;
  while (end < full.length && /[a-zA-Z]/.test(full[end])) end++;
  const word = full.slice(start + 1, end);
  return KNOWN_FUNCTIONS.has(word);
}

/**
 * Split runs of variable letters into explicit products.
 * xx → x*x, xyz → x*y*z. Function names (sin, cos...) are preserved.
 */
function splitVariableRuns(input: string): string {
  return input.replace(/[a-zA-Z]{2,}/g, (run) => {
    if (KNOWN_FUNCTIONS.has(run)) return run; // Keep function names
    // Split into single-letter products
    return run.split('').join('*');
  });
}
