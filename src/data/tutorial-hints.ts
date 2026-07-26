/**
 * Tutorial hints for each challenge.
 *
 * These show structural guidance without giving exact answers.
 * Format: conceptual explanation + formula pattern (with placeholders).
 *
 * Philosophy: guide the player toward understanding the shape of
 * the solution, not the specific values.
 */

export interface TutorialHint {
  /** Short description of what to build */
  concept: string;
  /** Formula structure with placeholders (a, b, c = values to discover) */
  patterns: string[];
  /** Extra guidance */
  tip: string;
}

/**
 * Map of challengeId -> tutorial hint data.
 */
export const TUTORIAL_HINTS: Record<string, TutorialHint> = {
  // Magic Hill - Challenge 1: Linear function
  hill_linear_01: {
    concept: 'Build a rising straight line to bridge the gap',
    patterns: [
      'y = a*x + b',
      'y = x + b',
    ],
    tip: 'A positive slope (a > 0) makes the line go up. The value "b" shifts it vertically.',
  },

  // Magic Hill - Challenge 2: Quadratic arc
  hill_quadratic_01: {
    concept: 'Build an arc that goes up and then comes back down',
    patterns: [
      'y = -a*x^2 + b*x + c',
      'y = -x^2 + b*x',
      'y = -(x-a)^2 + b',
    ],
    tip: 'A negative coefficient before x^2 creates a downward curve (an arch). Adjust "b" to control the height.',
  },

  // Magic Hill - Challenge 3: Steep rise
  hill_combined_01: {
    concept: 'Build a path that rises steeply toward the summit',
    patterns: [
      'y = a*x^2 + b',
      'y = sqrt(x) * a',
      'y = a*x + b',
    ],
    tip: 'You can use x^2 for exponential growth, or sqrt(x) for a curve that rises quickly then flattens. Pick values that reach the target height.',
  },
};

/**
 * Get a formatted tutorial hint string for display in the terminal.
 */
export function formatTutorialHint(challengeId: string): string | null {
  const hint = TUTORIAL_HINTS[challengeId];
  if (!hint) return null;

  const lines = [
    '┌─ TUTORIAL HINT ─────────────────────┐',
    '',
    `  ${hint.concept}`,
    '',
    '  Try structures like:',
    ...hint.patterns.map(p => `    → ${p}`),
    '',
    `  Tip: ${hint.tip}`,
    '',
    '└──────────────────────────────────────┘',
  ];

  return lines.join('\n');
}
