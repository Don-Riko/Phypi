import { ASTNode, NodeType } from './types';

/**
 * Evaluator - Safely evaluates an AST by walking the tree.
 *
 * Security: This evaluator does NOT use eval() or Function().
 * It only performs mathematical operations defined by the AST nodes.
 *
 * Supports:
 * - Arithmetic: +, -, *, /, ^
 * - Variables: substituted from provided context
 * - Functions: sin, cos, tan, sqrt, abs, log
 */

/**
 * Built-in mathematical functions.
 * Only these are callable from expressions.
 */
const MATH_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (x: number) => Math.sin(x),
  cos: (x: number) => Math.cos(x),
  tan: (x: number) => Math.tan(x),
  sqrt: (x: number) => Math.sqrt(x),
  abs: (x: number) => Math.abs(x),
  log: (x: number) => Math.log(x),
};

export class Evaluator {
  /**
   * Evaluate an AST node with given variable values.
   *
   * @param node The AST to evaluate
   * @param variables Variable name -> value mapping
   * @returns The numerical result
   * @throws Error if evaluation fails (division by zero, undefined variable, etc.)
   */
  evaluate(node: ASTNode, variables: Record<string, number> = {}): number {
    switch (node.type) {
      case NodeType.Number:
        return node.value;

      case NodeType.Variable:
        if (!(node.name in variables)) {
          throw new Error(`Undefined variable '${node.name}'`);
        }
        return variables[node.name];

      case NodeType.BinaryOp:
        return this.evaluateBinaryOp(node.operator, node.left, node.right, variables);

      case NodeType.UnaryOp:
        return this.evaluateUnaryOp(node.operator, node.operand, variables);

      case NodeType.FunctionCall:
        return this.evaluateFunction(node.name, node.args, variables);

      case NodeType.Assignment:
        // Evaluate the right side of the assignment
        return this.evaluate(node.expression, variables);

      default:
        throw new Error('Unknown AST node type');
    }
  }

  /**
   * Evaluate an expression for multiple x values, generating a trajectory.
   *
   * @param node AST to evaluate (should be in terms of x)
   * @param xRange Range configuration { min, max, step }
   * @param additionalVars Extra variables besides x
   * @returns Array of {x, y} points
   */
  generateTrajectory(
    node: ASTNode,
    xRange: { min: number; max: number; step: number },
    additionalVars: Record<string, number> = {}
  ): Array<{ x: number; y: number }> {
    const points: Array<{ x: number; y: number }> = [];

    for (let x = xRange.min; x <= xRange.max; x += xRange.step) {
      try {
        const y = this.evaluate(node, { ...additionalVars, x });
        if (isFinite(y)) {
          points.push({ x, y });
        }
      } catch {
        // Skip invalid points (e.g., division by zero at specific x)
      }
    }

    return points;
  }

  private evaluateBinaryOp(
    op: string,
    left: ASTNode,
    right: ASTNode,
    variables: Record<string, number>
  ): number {
    const l = this.evaluate(left, variables);
    const r = this.evaluate(right, variables);

    switch (op) {
      case '+': return l + r;
      case '-': return l - r;
      case '*': return l * r;
      case '/':
        if (r === 0) throw new Error('Division by zero');
        return l / r;
      case '^': return Math.pow(l, r);
      default:
        throw new Error(`Unknown operator '${op}'`);
    }
  }

  private evaluateUnaryOp(
    op: string,
    operand: ASTNode,
    variables: Record<string, number>
  ): number {
    const value = this.evaluate(operand, variables);
    return op === '-' ? -value : value;
  }

  private evaluateFunction(
    name: string,
    args: ASTNode[],
    variables: Record<string, number>
  ): number {
    const fn = MATH_FUNCTIONS[name];
    if (!fn) {
      throw new Error(`Unknown function '${name}'`);
    }

    const evaluatedArgs = args.map(arg => this.evaluate(arg, variables));
    return fn(...evaluatedArgs);
  }
}
