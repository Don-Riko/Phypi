/**
 * Math Engine barrel export.
 * The engine is independent of Phaser - pure TypeScript mathematical processing.
 */
export { MathEngine } from './MathEngine';
export { Parser } from './parser';
export { Evaluator } from './evaluator';
export { Lexer } from './lexer';
export { FeedbackGenerator } from './feedback';
export { normalizeNotation, insertImplicitMultiplication, NOTATION_RULES } from './notation';
export type { NotationRule, NormalizationResult } from './notation';
export * from './types';
