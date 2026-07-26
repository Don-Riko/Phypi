/**
 * Math Engine type definitions.
 * The engine is completely independent of Phaser - pure TypeScript logic.
 */

/**
 * Token types produced by the lexer.
 */
export enum TokenType {
  Number = 'NUMBER',
  Variable = 'VARIABLE',
  Plus = 'PLUS',
  Minus = 'MINUS',
  Multiply = 'MULTIPLY',
  Divide = 'DIVIDE',
  Power = 'POWER',
  LeftParen = 'LPAREN',
  RightParen = 'RPAREN',
  Equals = 'EQUALS',
  Comma = 'COMMA',
  Function = 'FUNCTION',
  EOF = 'EOF',
}

export interface Token {
  type: TokenType;
  value: string;
  position: number;
}

/**
 * AST Node types for the expression tree.
 */
export enum NodeType {
  Number = 'NumberLiteral',
  Variable = 'Variable',
  BinaryOp = 'BinaryOp',
  UnaryOp = 'UnaryOp',
  FunctionCall = 'FunctionCall',
  Assignment = 'Assignment',
}

export interface NumberNode {
  type: NodeType.Number;
  value: number;
}

export interface VariableNode {
  type: NodeType.Variable;
  name: string;
}

export interface BinaryOpNode {
  type: NodeType.BinaryOp;
  operator: '+' | '-' | '*' | '/' | '^';
  left: ASTNode;
  right: ASTNode;
}

export interface UnaryOpNode {
  type: NodeType.UnaryOp;
  operator: '+' | '-';
  operand: ASTNode;
}

export interface FunctionCallNode {
  type: NodeType.FunctionCall;
  name: string;
  args: ASTNode[];
}

export interface AssignmentNode {
  type: NodeType.Assignment;
  variable: string;
  expression: ASTNode;
}

export type ASTNode =
  | NumberNode
  | VariableNode
  | BinaryOpNode
  | UnaryOpNode
  | FunctionCallNode
  | AssignmentNode;

/**
 * Challenge context sent with evaluation requests.
 */
export interface ChallengeContext {
  id: string;
  concept: string;
  allowedOperations: string[];
  objective: string;
  targetPoints?: Array<{ x: number; y: number }>;
  xRange?: { min: number; max: number; step: number };
}

/**
 * Result of evaluating a mathematical expression.
 */
export interface EvaluationResult {
  valid: boolean;
  expression: string;
  ast?: ASTNode;
  trajectory?: Array<{ x: number; y: number }>;
  goalReached: boolean;
  score: EvaluationScore;
  feedback: FeedbackMessage;
  error?: string;
}

export interface EvaluationScore {
  accuracy: number;    // 0-100
  efficiency: number;  // 0-100
  creativity: number;  // 0-100
  overall: number;     // 0-100
}

export interface FeedbackMessage {
  type: 'success' | 'partial' | 'error' | 'hint';
  message: string;
  details?: string;
}
