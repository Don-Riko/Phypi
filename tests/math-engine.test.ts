import { describe, it, expect } from 'vitest';
import { Lexer } from '../src/math-engine/lexer';
import { Parser } from '../src/math-engine/parser';
import { Evaluator } from '../src/math-engine/evaluator';
import { MathEngine } from '../src/math-engine/MathEngine';
import { NodeType, TokenType } from '../src/math-engine/types';

describe('Lexer', () => {
  it('should tokenize a simple number', () => {
    const lexer = new Lexer('42');
    const tokens = lexer.tokenize();
    expect(tokens[0].type).toBe(TokenType.Number);
    expect(tokens[0].value).toBe('42');
  });

  it('should tokenize decimal numbers', () => {
    const lexer = new Lexer('3.14');
    const tokens = lexer.tokenize();
    expect(tokens[0].type).toBe(TokenType.Number);
    expect(tokens[0].value).toBe('3.14');
  });

  it('should tokenize variables', () => {
    const lexer = new Lexer('x');
    const tokens = lexer.tokenize();
    expect(tokens[0].type).toBe(TokenType.Variable);
    expect(tokens[0].value).toBe('x');
  });

  it('should tokenize operators', () => {
    const lexer = new Lexer('+ - * / ^');
    const tokens = lexer.tokenize();
    expect(tokens[0].type).toBe(TokenType.Plus);
    expect(tokens[1].type).toBe(TokenType.Minus);
    expect(tokens[2].type).toBe(TokenType.Multiply);
    expect(tokens[3].type).toBe(TokenType.Divide);
    expect(tokens[4].type).toBe(TokenType.Power);
  });

  it('should tokenize functions', () => {
    const lexer = new Lexer('sin(x)');
    const tokens = lexer.tokenize();
    expect(tokens[0].type).toBe(TokenType.Function);
    expect(tokens[0].value).toBe('sin');
  });

  it('should tokenize a complete expression', () => {
    const lexer = new Lexer('y = -0.5*x^2 + 5');
    const tokens = lexer.tokenize();
    expect(tokens.length).toBeGreaterThan(5);
    expect(tokens[0].type).toBe(TokenType.Variable); // y
    expect(tokens[1].type).toBe(TokenType.Equals);   // =
  });

  it('should throw on invalid characters', () => {
    const lexer = new Lexer('x & y');
    expect(() => lexer.tokenize()).toThrow();
  });
});

describe('Parser', () => {
  const parser = new Parser();

  it('should parse a number', () => {
    const ast = parser.parse('42');
    expect(ast.type).toBe(NodeType.Number);
    if (ast.type === NodeType.Number) {
      expect(ast.value).toBe(42);
    }
  });

  it('should parse addition', () => {
    const ast = parser.parse('2 + 3');
    expect(ast.type).toBe(NodeType.BinaryOp);
    if (ast.type === NodeType.BinaryOp) {
      expect(ast.operator).toBe('+');
    }
  });

  it('should respect operator precedence', () => {
    const ast = parser.parse('2 + 3 * 4');
    expect(ast.type).toBe(NodeType.BinaryOp);
    if (ast.type === NodeType.BinaryOp) {
      expect(ast.operator).toBe('+');
      expect(ast.right.type).toBe(NodeType.BinaryOp);
    }
  });

  it('should parse assignment', () => {
    const ast = parser.parse('y = 2*x + 1');
    expect(ast.type).toBe(NodeType.Assignment);
    if (ast.type === NodeType.Assignment) {
      expect(ast.variable).toBe('y');
    }
  });

  it('should parse parentheses', () => {
    const ast = parser.parse('(2 + 3) * 4');
    expect(ast.type).toBe(NodeType.BinaryOp);
    if (ast.type === NodeType.BinaryOp) {
      expect(ast.operator).toBe('*');
      expect(ast.left.type).toBe(NodeType.BinaryOp);
    }
  });

  it('should parse unary negation', () => {
    const ast = parser.parse('-5');
    expect(ast.type).toBe(NodeType.UnaryOp);
  });

  it('should parse function calls', () => {
    const ast = parser.parse('sin(x)');
    expect(ast.type).toBe(NodeType.FunctionCall);
    if (ast.type === NodeType.FunctionCall) {
      expect(ast.name).toBe('sin');
      expect(ast.args.length).toBe(1);
    }
  });

  it('should parse power operator (right-associative)', () => {
    const ast = parser.parse('x^2^3');
    expect(ast.type).toBe(NodeType.BinaryOp);
    if (ast.type === NodeType.BinaryOp) {
      expect(ast.operator).toBe('^');
      expect(ast.right.type).toBe(NodeType.BinaryOp);
    }
  });

  it('should throw on invalid syntax', () => {
    expect(() => parser.parse('2 +')).toThrow();
    expect(() => parser.parse('(2 + 3')).toThrow();
    expect(() => parser.parse('')).toThrow();
  });
});

describe('Evaluator', () => {
  const evaluator = new Evaluator();
  const parser = new Parser();

  function evalExpr(expr: string, vars: Record<string, number> = {}): number {
    const ast = parser.parse(expr);
    return evaluator.evaluate(ast, vars);
  }

  it('should evaluate numbers', () => {
    expect(evalExpr('42')).toBe(42);
    expect(evalExpr('3.14')).toBeCloseTo(3.14);
  });

  it('should evaluate addition', () => {
    expect(evalExpr('2 + 3')).toBe(5);
  });

  it('should evaluate subtraction', () => {
    expect(evalExpr('10 - 4')).toBe(6);
  });

  it('should evaluate multiplication', () => {
    expect(evalExpr('3 * 7')).toBe(21);
  });

  it('should evaluate division', () => {
    expect(evalExpr('10 / 2')).toBe(5);
  });

  it('should evaluate power', () => {
    expect(evalExpr('2^3')).toBe(8);
  });

  it('should evaluate complex expressions', () => {
    expect(evalExpr('2 + 3 * 4')).toBe(14);
    expect(evalExpr('(2 + 3) * 4')).toBe(20);
  });

  it('should evaluate with variables', () => {
    expect(evalExpr('x + 1', { x: 5 })).toBe(6);
    expect(evalExpr('2*x + y', { x: 3, y: 1 })).toBe(7);
  });

  it('should evaluate functions', () => {
    expect(evalExpr('sin(0)')).toBeCloseTo(0);
    expect(evalExpr('cos(0)')).toBeCloseTo(1);
    expect(evalExpr('sqrt(9)')).toBe(3);
    expect(evalExpr('abs(-5)')).toBe(5);
  });

  it('should evaluate quadratic expression', () => {
    // y = -0.5*x^2 + 5 at x=0 should be 5
    expect(evalExpr('-0.5*x^2 + 5', { x: 0 })).toBe(5);
    // at x=2: -0.5*4 + 5 = 3
    expect(evalExpr('-0.5*x^2 + 5', { x: 2 })).toBe(3);
  });

  it('should evaluate unary negation', () => {
    expect(evalExpr('-5')).toBe(-5);
    expect(evalExpr('-(2+3)')).toBe(-5);
  });

  it('should throw on division by zero', () => {
    expect(() => evalExpr('1/0')).toThrow('Division by zero');
  });

  it('should throw on undefined variable', () => {
    expect(() => evalExpr('x + 1')).toThrow("Undefined variable 'x'");
  });

  it('should generate trajectory', () => {
    const ast = parser.parse('x + 1');
    const trajectory = evaluator.generateTrajectory(
      ast, { min: 0, max: 3, step: 1 }
    );
    expect(trajectory).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 3 },
      { x: 3, y: 4 },
    ]);
  });
});

describe('MathEngine', () => {
  const engine = new MathEngine();

  it('should evaluate a valid expression', () => {
    const result = engine.evaluate('y = x + 2', {
      id: 'test_01',
      concept: 'functions',
      allowedOperations: ['+', '-', '*', '/'],
      objective: 'Reach target',
      targetPoints: [{ x: 5, y: 7 }],
      xRange: { min: 0, max: 10, step: 1 },
    });

    expect(result.valid).toBe(true);
    expect(result.trajectory).toBeDefined();
    expect(result.trajectory!.length).toBeGreaterThan(0);
    expect(result.goalReached).toBe(true);
  });

  it('should return error on invalid syntax', () => {
    const result = engine.evaluate('2 +', {
      id: 'test_02',
      concept: 'functions',
      allowedOperations: ['+'],
      objective: 'Test',
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('should track attempt counts', () => {
    engine.resetAttempts('track_test');
    expect(engine.getAttemptCount('track_test')).toBe(0);

    engine.evaluate('x', {
      id: 'track_test',
      concept: 'functions',
      allowedOperations: ['+'],
      objective: 'Test',
      xRange: { min: 0, max: 5, step: 1 },
    });

    expect(engine.getAttemptCount('track_test')).toBe(1);
  });

  it('should evaluate quadratic trajectory', () => {
    const result = engine.evaluate('y = -0.5*x^2 + 5', {
      id: 'quadratic_test',
      concept: 'functions',
      allowedOperations: ['+', '-', '*', '^'],
      objective: 'Reach platform',
      targetPoints: [{ x: 0, y: 5 }],
      xRange: { min: -3, max: 3, step: 0.5 },
    });

    expect(result.valid).toBe(true);
    expect(result.goalReached).toBe(true);
    expect(result.score.overall).toBeGreaterThan(0);
  });

  it('should evaluate single point with evaluateAt', () => {
    expect(engine.evaluateAt('x^2', 3)).toBe(9);
    expect(engine.evaluateAt('y = 2*x + 1', 4)).toBe(9);
  });

  it('should provide meaningful feedback', () => {
    const result = engine.evaluate('y = x + 100', {
      id: 'feedback_test',
      concept: 'functions',
      allowedOperations: ['+'],
      objective: 'Reach platform at (5, 7)',
      targetPoints: [{ x: 5, y: 7 }],
      xRange: { min: 0, max: 10, step: 1 },
    });

    expect(result.feedback.message).toBeTruthy();
    expect(result.feedback.type).toBeDefined();
  });
});
