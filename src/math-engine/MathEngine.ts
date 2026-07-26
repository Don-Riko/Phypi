import { Parser } from './parser';
import { Evaluator } from './evaluator';
import { FeedbackGenerator } from './feedback';
import {
  ASTNode,
  NodeType,
  ChallengeContext,
  EvaluationResult,
} from './types';

/**
 * MathEngine - Main entry point for the mathematical evaluation system.
 *
 * Orchestrates: parsing -> evaluation -> trajectory -> scoring -> feedback
 *
 * This engine is completely independent of Phaser.
 * It only processes mathematical input and returns structured results.
 */
export class MathEngine {
  private parser: Parser;
  private evaluator: Evaluator;
  private feedback: FeedbackGenerator;
  private attemptCounts: Map<string, number> = new Map();

  constructor() {
    this.parser = new Parser();
    this.evaluator = new Evaluator();
    this.feedback = new FeedbackGenerator();
  }

  /**
   * Evaluate a mathematical expression against a challenge context.
   *
   * @param expression Raw expression string from the player
   * @param context Challenge definition (target, constraints, etc.)
   * @returns Complete evaluation result with feedback
   */
  evaluate(expression: string, context: ChallengeContext): EvaluationResult {
    // Track attempts per challenge
    const attempts = (this.attemptCounts.get(context.id) ?? 0) + 1;
    this.attemptCounts.set(context.id, attempts);

    // Step 1: Parse expression
    let ast: ASTNode;
    try {
      ast = this.parser.parse(expression);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Parse error';
      return {
        valid: false,
        expression,
        goalReached: false,
        score: { accuracy: 0, efficiency: 0, creativity: 0, overall: 0 },
        feedback: { type: 'error', message: `Syntax error: ${msg}` },
        error: msg,
      };
    }

    // Step 2: Extract evaluable expression
    const evalNode = ast.type === NodeType.Assignment ? ast.expression : ast;

    // Step 3: Generate trajectory
    const xRange = context.xRange ?? { min: 0, max: 10, step: 0.5 };
    const trajectory = this.evaluator.generateTrajectory(evalNode, xRange);

    if (trajectory.length === 0) {
      return {
        valid: true,
        expression,
        ast,
        trajectory: [],
        goalReached: false,
        score: { accuracy: 0, efficiency: 0, creativity: 0, overall: 0 },
        feedback: {
          type: 'error',
          message: 'The expression produces no valid points.',
          details: 'Check for division by zero or undefined operations.',
        },
      };
    }

    // Step 4: Check if goal is reached
    const targetPoints = context.targetPoints ?? [];
    const { goalReached, accuracy, nearestDistance } = this.checkGoal(
      trajectory,
      targetPoints
    );

    // Step 5: Calculate score
    const complexity = this.calculateComplexity(ast);
    const score = this.feedback.calculateScore({
      goalReached,
      accuracy,
      attemptCount: attempts,
      expressionComplexity: complexity,
    });

    // Step 6: Generate feedback
    const feedbackMsg = this.feedback.generate({
      goalReached,
      accuracy,
      nearestDistance,
      trajectoryLength: trajectory.length,
      attemptCount: attempts,
    });

    return {
      valid: true,
      expression,
      ast,
      trajectory,
      goalReached,
      score,
      feedback: feedbackMsg,
    };
  }

  /**
   * Parse an expression without evaluation (for validation).
   */
  parse(expression: string): ASTNode {
    return this.parser.parse(expression);
  }

  /**
   * Evaluate an expression for a single x value.
   */
  evaluateAt(expression: string, x: number): number {
    const ast = this.parser.parse(expression);
    const evalNode = ast.type === NodeType.Assignment ? ast.expression : ast;
    return this.evaluator.evaluate(evalNode, { x });
  }

  /**
   * Reset attempt counter for a challenge.
   */
  resetAttempts(challengeId: string): void {
    this.attemptCounts.delete(challengeId);
  }

  /**
   * Get current attempt count for a challenge.
   */
  getAttemptCount(challengeId: string): number {
    return this.attemptCounts.get(challengeId) ?? 0;
  }

  /**
   * Check if the trajectory reaches any target point within threshold.
   */
  private checkGoal(
    trajectory: Array<{ x: number; y: number }>,
    targets: Array<{ x: number; y: number }>,
    threshold: number = 30
  ): { goalReached: boolean; accuracy: number; nearestDistance: number } {
    if (targets.length === 0) {
      return { goalReached: true, accuracy: 100, nearestDistance: 0 };
    }

    let closestDistance = Infinity;

    for (const target of targets) {
      for (const point of trajectory) {
        const dist = Math.sqrt(
          (point.x - target.x) ** 2 + (point.y - target.y) ** 2
        );
        if (dist < closestDistance) {
          closestDistance = dist;
        }
      }
    }

    const goalReached = closestDistance <= threshold;
    const accuracy = goalReached
      ? Math.max(80, 100 - closestDistance)
      : Math.max(0, 100 - closestDistance * 0.5);

    return {
      goalReached,
      accuracy: Math.min(100, Math.max(0, accuracy)),
      nearestDistance: closestDistance,
    };
  }

  /**
   * Calculate expression complexity (number of AST nodes).
   */
  private calculateComplexity(node: ASTNode): number {
    switch (node.type) {
      case NodeType.Number:
      case NodeType.Variable:
        return 1;
      case NodeType.UnaryOp:
        return 1 + this.calculateComplexity(node.operand);
      case NodeType.BinaryOp:
        return 1 + this.calculateComplexity(node.left) + this.calculateComplexity(node.right);
      case NodeType.FunctionCall:
        return 1 + node.args.reduce((sum, arg) => sum + this.calculateComplexity(arg), 0);
      case NodeType.Assignment:
        return 1 + this.calculateComplexity(node.expression);
      default:
        return 1;
    }
  }
}
