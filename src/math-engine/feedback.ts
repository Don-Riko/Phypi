import { FeedbackMessage, EvaluationScore } from './types';

/**
 * FeedbackGenerator - Converts evaluation results into educational messages.
 *
 * Philosophy: feedback should teach without giving the answer.
 * Messages guide the player toward understanding, not memorization.
 */

export interface FeedbackContext {
  goalReached: boolean;
  accuracy: number;
  nearestDistance?: number;
  trajectoryLength?: number;
  attemptCount?: number;
}

export class FeedbackGenerator {
  /**
   * Generate feedback message based on evaluation context.
   */
  generate(context: FeedbackContext): FeedbackMessage {
    if (context.goalReached) {
      return this.generateSuccess(context);
    }

    if (context.accuracy >= 70) {
      return this.generatePartialSuccess(context);
    }

    if (context.accuracy >= 30) {
      return this.generateHint(context);
    }

    return this.generateError(context);
  }

  /**
   * Generate score from evaluation metrics.
   */
  calculateScore(context: {
    goalReached: boolean;
    accuracy: number;
    attemptCount: number;
    expressionComplexity: number;
  }): EvaluationScore {
    const accuracy = context.goalReached ? Math.max(context.accuracy, 80) : context.accuracy;

    // Efficiency: fewer attempts = better
    const efficiency = Math.max(0, 100 - (context.attemptCount - 1) * 15);

    // Creativity: simpler solutions score higher (elegant = creative)
    const creativity = context.expressionComplexity <= 3
      ? 90
      : context.expressionComplexity <= 5
      ? 70
      : context.expressionComplexity <= 8
      ? 50
      : 30;

    const overall = Math.round(
      accuracy * 0.40 +
      efficiency * 0.25 +
      creativity * 0.20 +
      (context.goalReached ? 15 : 0) // Learning progress bonus
    );

    return {
      accuracy: Math.round(accuracy),
      efficiency: Math.round(efficiency),
      creativity: Math.round(creativity),
      overall: Math.min(100, overall),
    };
  }

  private generateSuccess(context: FeedbackContext): FeedbackMessage {
    const messages = [
      'Excellent trajectory! The robot reaches the target.',
      'Solution detected. Path confirmed.',
      'The mathematical model works perfectly.',
      'Efficient solution. Energy usage optimal.',
    ];

    const message = context.accuracy >= 95
      ? messages[0]
      : context.accuracy >= 85
      ? messages[1]
      : messages[2];

    return {
      type: 'success',
      message,
      details: context.trajectoryLength !== undefined
        ? `Path length: ${context.trajectoryLength} units`
        : undefined,
    };
  }

  private generatePartialSuccess(context: FeedbackContext): FeedbackMessage {
    if (context.nearestDistance !== undefined && context.nearestDistance < 50) {
      return {
        type: 'partial',
        message: 'The path gets close but does not quite reach the target.',
        details: 'Try adjusting the function parameters to extend the trajectory.',
      };
    }

    return {
      type: 'partial',
      message: 'The robot starts moving correctly, but the path ends before reaching the platform.',
      details: 'Consider modifying the function behavior at larger values.',
    };
  }

  private generateHint(context: FeedbackContext): FeedbackMessage {
    if (context.accuracy < 50) {
      return {
        type: 'hint',
        message: 'The trajectory does not reach the target area. Try changing the direction.',
        details: 'Think about which type of function creates the shape you need.',
      };
    }

    return {
      type: 'hint',
      message: 'Interesting approach, but the path needs adjustment.',
      details: 'The function determines how the robot moves. Experiment with different values.',
    };
  }

  private generateError(context: FeedbackContext): FeedbackMessage {
    if (context.accuracy === 0) {
      return {
        type: 'error',
        message: 'The trajectory does not move toward the objective.',
        details: 'Try a different approach. What kind of curve would reach upward?',
      };
    }

    return {
      type: 'error',
      message: 'The solution does not achieve the intended goal.',
      details: `Distance from target: ${context.nearestDistance?.toFixed(0) ?? 'unknown'} units.`,
    };
  }
}
