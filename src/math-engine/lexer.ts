import { Token, TokenType } from './types';
import { normalizeNotation } from './notation';

/**
 * Allowed function names in the math engine.
 * Only these are recognized as function calls.
 */
const ALLOWED_FUNCTIONS = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'log']);

/**
 * Lexer - Tokenizes mathematical expression strings into a stream of tokens.
 *
 * Security: This lexer only recognizes mathematical syntax.
 * It cannot execute code or produce arbitrary tokens.
 *
 * Supported syntax:
 * - Numbers (integers and decimals): 42, 3.14
 * - Variables: x, y
 * - Operators: +, -, *, /, ^
 * - Grouping: ( )
 * - Assignment: =
 * - Functions: sin, cos, tan, sqrt, abs, log
 */
export class Lexer {
  private input: string;
  private position: number = 0;

  constructor(input: string) {
    // Normalize alternative notation (**, ×, ÷, superscripts, implicit mult, etc.)
    const stripped = input.replace(/\s+/g, '');
    this.input = normalizeNotation(stripped).normalized;
  }

  /**
   * Tokenize the entire input string.
   * @throws Error if an unexpected character is encountered.
   */
  tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.position < this.input.length) {
      const token = this.nextToken();
      if (token) {
        tokens.push(token);
      }
    }

    tokens.push({ type: TokenType.EOF, value: '', position: this.position });
    return tokens;
  }

  private nextToken(): Token | null {
    const char = this.input[this.position];
    const pos = this.position;

    // Numbers (including decimals)
    if (this.isDigit(char) || (char === '.' && this.isDigit(this.peek(1)))) {
      return this.readNumber();
    }

    // Identifiers (variables or functions)
    if (this.isLetter(char)) {
      return this.readIdentifier();
    }

    // Single-character tokens
    switch (char) {
      case '+': this.position++; return { type: TokenType.Plus, value: '+', position: pos };
      case '-': this.position++; return { type: TokenType.Minus, value: '-', position: pos };
      case '*': this.position++; return { type: TokenType.Multiply, value: '*', position: pos };
      case '/': this.position++; return { type: TokenType.Divide, value: '/', position: pos };
      case '^': this.position++; return { type: TokenType.Power, value: '^', position: pos };
      case '(': this.position++; return { type: TokenType.LeftParen, value: '(', position: pos };
      case ')': this.position++; return { type: TokenType.RightParen, value: ')', position: pos };
      case '=': this.position++; return { type: TokenType.Equals, value: '=', position: pos };
      case ',': this.position++; return { type: TokenType.Comma, value: ',', position: pos };
      default:
        throw new Error(`Unexpected character '${char}' at position ${pos}`);
    }
  }

  private readNumber(): Token {
    const start = this.position;
    let hasDecimal = false;

    while (this.position < this.input.length) {
      const char = this.input[this.position];
      if (this.isDigit(char)) {
        this.position++;
      } else if (char === '.' && !hasDecimal) {
        hasDecimal = true;
        this.position++;
      } else {
        break;
      }
    }

    return {
      type: TokenType.Number,
      value: this.input.slice(start, this.position),
      position: start,
    };
  }

  private readIdentifier(): Token {
    const start = this.position;

    while (this.position < this.input.length && this.isLetter(this.input[this.position])) {
      this.position++;
    }

    const value = this.input.slice(start, this.position);

    // Check if it's a known function
    if (ALLOWED_FUNCTIONS.has(value)) {
      return { type: TokenType.Function, value, position: start };
    }

    // Otherwise it's a variable
    return { type: TokenType.Variable, value, position: start };
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
  }

  private isLetter(char: string): boolean {
    return (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z');
  }

  private peek(offset: number): string {
    return this.input[this.position + offset] ?? '';
  }
}
