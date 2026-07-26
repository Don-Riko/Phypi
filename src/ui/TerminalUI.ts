import Phaser from 'phaser';
import { MathEngine, ChallengeContext, EvaluationResult } from '../math-engine';
import { EventBus, GameEvents } from '../systems/EventBus';
import { formatTutorialHint } from '../data/tutorial-hints';

/**
 * Terminal state for UI rendering.
 */
export enum TerminalState {
  Closed = 'closed',
  Opening = 'opening',
  Active = 'active',
  Processing = 'processing',
  ShowingResult = 'showing_result',
  Closing = 'closing',
}

/**
 * TerminalUI - In-game mathematical terminal interface.
 *
 * This is the primary interaction point between the player
 * and the Math Engine. It renders as a retro-style computer
 * overlay when activated.
 *
 * Responsibilities:
 * - Display terminal overlay on screen
 * - Accept text input from DOM input element
 * - Send expressions to MathEngine
 * - Display results and feedback
 * - Visualize trajectories
 * - Emit events on completion
 */
export class TerminalUI {
  private scene: Phaser.Scene;
  private mathEngine: MathEngine;
  private state: TerminalState = TerminalState.Closed;
  private currentChallenge: ChallengeContext | null = null;
  private lastResult: EvaluationResult | null = null;
  private tutorialMode: boolean = false;

  // UI containers
  private container!: Phaser.GameObjects.Container;
  private background!: Phaser.GameObjects.Graphics;
  private titleText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private inputText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private trajectoryGraphics!: Phaser.GameObjects.Graphics;

  // DOM input (hidden, captures keyboard)
  private inputElement: HTMLInputElement | null = null;
  private currentInput: string = '';
  private cursorBlink: boolean = true;
  private cursorTimer!: Phaser.Time.TimerEvent;

  // Layout constants
  private readonly WIDTH = 600;
  private readonly HEIGHT = 400;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.mathEngine = new MathEngine();
    this.createUI();
    this.hide();
  }

  /**
   * Set whether tutorial mode is active.
   */
  setTutorialMode(enabled: boolean): void {
    this.tutorialMode = enabled;
  }

  /**
   * Open the terminal with a specific challenge.
   */
  open(challenge: ChallengeContext): void {
    if (this.state !== TerminalState.Closed) return;

    this.currentChallenge = challenge;
    this.currentInput = '';
    this.lastResult = null;
    this.state = TerminalState.Active;

    this.show();
    this.updateDisplay();
    this.createInputHandler();

    EventBus.emit(GameEvents.TERMINAL_OPENED, { challengeId: challenge.id });
  }

  /**
   * Close the terminal.
   */
  close(): void {
    if (this.state === TerminalState.Closed) return;

    this.state = TerminalState.Closed;
    this.hide();
    this.destroyInputHandler();
    this.clearTrajectory();

    EventBus.emit(GameEvents.TERMINAL_CLOSED, {
      challengeId: this.currentChallenge?.id,
    });
  }

  /**
   * Check if terminal is currently open.
   */
  isOpen(): boolean {
    return this.state !== TerminalState.Closed;
  }

  /**
   * Get the last evaluation result (for world response).
   */
  getLastResult(): EvaluationResult | null {
    return this.lastResult;
  }

  /**
   * Update terminal state (call from scene update).
   */
  update(): void {
    if (this.state === TerminalState.Closed) return;
    this.updateCursor();
  }

  /**
   * Create all UI elements for the terminal overlay.
   */
  private createUI(): void {
    const cx = this.scene.cameras.main.width / 2;
    const cy = this.scene.cameras.main.height / 2;

    this.container = this.scene.add.container(cx, cy);
    this.container.setScrollFactor(0);
    this.container.setDepth(200);

    // Background panel
    this.background = this.scene.add.graphics();
    this.drawBackground();
    this.container.add(this.background);

    // Title
    this.titleText = this.scene.add.text(0, -this.HEIGHT / 2 + 20, '[ FUNCTION TERMINAL ]', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ff88',
    }).setOrigin(0.5, 0);
    this.container.add(this.titleText);

    // Challenge prompt
    this.promptText = this.scene.add.text(
      -this.WIDTH / 2 + 20, -this.HEIGHT / 2 + 50,
      '', { fontFamily: 'monospace', fontSize: '11px', color: '#aaaacc', wordWrap: { width: this.WIDTH - 40 } }
    ).setOrigin(0, 0);
    this.container.add(this.promptText);

    // Input display
    this.inputText = this.scene.add.text(
      -this.WIDTH / 2 + 20, 20,
      '> ', { fontFamily: 'monospace', fontSize: '16px', color: '#00ff88' }
    ).setOrigin(0, 0);
    this.container.add(this.inputText);

    // Feedback area
    this.feedbackText = this.scene.add.text(
      -this.WIDTH / 2 + 20, 60,
      '', { fontFamily: 'monospace', fontSize: '11px', color: '#ffffff', wordWrap: { width: this.WIDTH - 40 } }
    ).setOrigin(0, 0);
    this.container.add(this.feedbackText);

    // Score display
    this.scoreText = this.scene.add.text(
      this.WIDTH / 2 - 20, 60,
      '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffaa00', align: 'right' }
    ).setOrigin(1, 0);
    this.container.add(this.scoreText);

    // Hint text
    this.hintText = this.scene.add.text(
      0, this.HEIGHT / 2 - 30,
      '[Enter] Submit  |  [Esc] Close', {
        fontFamily: 'monospace', fontSize: '9px', color: '#666688',
      }
    ).setOrigin(0.5);
    this.container.add(this.hintText);

    // Trajectory visualization area
    this.trajectoryGraphics = this.scene.add.graphics();
    this.trajectoryGraphics.setScrollFactor(0);
    this.trajectoryGraphics.setDepth(201);

    // Cursor blink timer
    this.cursorTimer = this.scene.time.addEvent({
      delay: 500,
      callback: () => { this.cursorBlink = !this.cursorBlink; },
      loop: true,
    });
  }

  private drawBackground(): void {
    this.background.clear();
    // Outer border
    this.background.fillStyle(0x0a0a1a, 0.95);
    this.background.fillRoundedRect(-this.WIDTH / 2, -this.HEIGHT / 2, this.WIDTH, this.HEIGHT, 8);
    // Border line
    this.background.lineStyle(2, 0x00ff88, 0.6);
    this.background.strokeRoundedRect(-this.WIDTH / 2, -this.HEIGHT / 2, this.WIDTH, this.HEIGHT, 8);
    // Inner screen area
    this.background.fillStyle(0x001111, 0.8);
    this.background.fillRect(-this.WIDTH / 2 + 10, -this.HEIGHT / 2 + 45, this.WIDTH - 20, this.HEIGHT - 90);
    // Scan line effect
    this.background.lineStyle(1, 0x003322, 0.15);
    for (let y = -this.HEIGHT / 2 + 50; y < this.HEIGHT / 2 - 50; y += 4) {
      this.background.lineBetween(-this.WIDTH / 2 + 15, y, this.WIDTH / 2 - 15, y);
    }
  }

  /**
   * Create DOM input handler for keyboard capture.
   */
  private createInputHandler(): void {
    // Use Phaser keyboard events for input
    if (!this.scene.input.keyboard) return;

    this.scene.input.keyboard.on('keydown', this.handleKeyDown, this);
  }

  private destroyInputHandler(): void {
    if (!this.scene.input.keyboard) return;
    this.scene.input.keyboard.off('keydown', this.handleKeyDown, this);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (this.state !== TerminalState.Active && this.state !== TerminalState.ShowingResult) return;

    if (event.key === 'Escape') {
      this.close();
      return;
    }

    if (this.state === TerminalState.ShowingResult) {
      // Any key in result state resets for new input
      if (event.key === 'Enter') {
        if (this.lastResult?.goalReached) {
          this.close();
        } else {
          this.state = TerminalState.Active;
          this.currentInput = '';
          this.feedbackText.setText('');
          this.scoreText.setText('');
          this.clearTrajectory();
          this.updateDisplay();
        }
      }
      return;
    }

    // Active state: handle text input
    if (event.key === 'Enter') {
      this.submitExpression();
    } else if (event.key === 'Backspace') {
      this.currentInput = this.currentInput.slice(0, -1);
      this.updateDisplay();
    } else if (event.key.length === 1 && this.isAllowedChar(event.key)) {
      this.currentInput += event.key;
      this.updateDisplay();
    }
  }

  /**
   * Submit the current expression for evaluation.
   */
  private submitExpression(): void {
    if (!this.currentChallenge || this.currentInput.trim() === '') return;

    this.state = TerminalState.Processing;
    this.updateDisplay();

    // Simulate brief processing delay for feel
    this.scene.time.delayedCall(300, () => {
      const result = this.mathEngine.evaluate(this.currentInput, this.currentChallenge!);
      this.lastResult = result;
      this.state = TerminalState.ShowingResult;
      this.showResult(result);

      // Emit appropriate event
      if (result.goalReached) {
        EventBus.emit(GameEvents.SOLUTION_VALID, {
          challengeId: this.currentChallenge!.id,
          result,
        });
      } else {
        EventBus.emit(GameEvents.SOLUTION_FAILED, {
          challengeId: this.currentChallenge!.id,
          result,
        });
      }
    });
  }

  /**
   * Display evaluation result.
   */
  private showResult(result: EvaluationResult): void {
    // Feedback message
    const colorMap = {
      success: '#00ff66',
      partial: '#ffaa00',
      hint: '#4488ff',
      error: '#ff4444',
    };
    const color = colorMap[result.feedback.type];
    this.feedbackText.setColor(color);
    let feedbackStr = result.feedback.message;
    if (result.feedback.details) {
      feedbackStr += '\n' + result.feedback.details;
    }
    this.feedbackText.setText(feedbackStr);

    // Score display (only if valid)
    if (result.valid && result.score.overall > 0) {
      this.scoreText.setText(
        `Accuracy: ${result.score.accuracy}%\n` +
        `Efficiency: ${result.score.efficiency}%\n` +
        `Creativity: ${result.score.creativity}%\n` +
        `─────────\n` +
        `Overall: ${result.score.overall}%`
      );
    }

    // Visualize trajectory
    if (result.trajectory && result.trajectory.length > 0) {
      this.drawTrajectory(result.trajectory);
    }

    // Update hint text
    if (result.goalReached) {
      this.hintText.setText('[Enter] Complete  |  [Esc] Close');
      this.hintText.setColor('#00ff88');
    } else {
      this.hintText.setText('[Enter] Try Again  |  [Esc] Close');
      this.hintText.setColor('#ffaa00');
    }
  }

  /**
   * Draw trajectory visualization in the terminal.
   */
  private drawTrajectory(points: Array<{ x: number; y: number }>): void {
    this.trajectoryGraphics.clear();

    const cx = this.scene.cameras.main.width / 2;
    const cy = this.scene.cameras.main.height / 2;
    const graphX = cx - this.WIDTH / 2 + 30;
    const graphY = cy - this.HEIGHT / 2 + 100;
    const graphW = this.WIDTH / 2 - 50;
    const graphH = 120;

    // Find data bounds
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;

    // Draw axes
    this.trajectoryGraphics.lineStyle(1, 0x334455, 0.6);
    this.trajectoryGraphics.lineBetween(graphX, graphY + graphH, graphX + graphW, graphY + graphH);
    this.trajectoryGraphics.lineBetween(graphX, graphY, graphX, graphY + graphH);

    // Draw trajectory curve
    this.trajectoryGraphics.lineStyle(2, 0x00ff88, 0.9);
    this.trajectoryGraphics.beginPath();
    for (let i = 0; i < points.length; i++) {
      const px = graphX + ((points[i].x - minX) / rangeX) * graphW;
      const py = graphY + graphH - ((points[i].y - minY) / rangeY) * graphH;
      if (i === 0) {
        this.trajectoryGraphics.moveTo(px, py);
      } else {
        this.trajectoryGraphics.lineTo(px, py);
      }
    }
    this.trajectoryGraphics.strokePath();

    // Draw target points if available
    if (this.currentChallenge?.targetPoints) {
      this.trajectoryGraphics.fillStyle(0xff4444, 1);
      for (const t of this.currentChallenge.targetPoints) {
        const tx = graphX + ((t.x - minX) / rangeX) * graphW;
        const ty = graphY + graphH - ((t.y - minY) / rangeY) * graphH;
        this.trajectoryGraphics.fillCircle(tx, ty, 4);
      }
    }
  }

  private clearTrajectory(): void {
    this.trajectoryGraphics.clear();
  }

  /**
   * Update the input display with cursor.
   */
  private updateDisplay(): void {
    if (!this.currentChallenge) return;

    // Build prompt text
    let prompt = `Objective: ${this.currentChallenge.objective}\n` +
      `Concept: ${this.currentChallenge.concept}\n` +
      `Allowed: ${this.currentChallenge.allowedOperations.join(' ')}`;

    // Add tutorial hint if enabled
    if (this.tutorialMode) {
      const hint = formatTutorialHint(this.currentChallenge.id);
      if (hint) {
        prompt += '\n\n' + hint;
      }
    }

    this.promptText.setText(prompt);

    // Update input with cursor
    const cursor = this.cursorBlink ? '█' : ' ';
    if (this.state === TerminalState.Processing) {
      this.inputText.setText('> Calculating...');
      this.inputText.setColor('#4488ff');
    } else {
      this.inputText.setText(`> ${this.currentInput}${cursor}`);
      this.inputText.setColor('#00ff88');
    }
  }

  private updateCursor(): void {
    if (this.state === TerminalState.Active) {
      const cursor = this.cursorBlink ? '█' : ' ';
      this.inputText.setText(`> ${this.currentInput}${cursor}`);
    }
  }

  /**
   * Check if a character is allowed in mathematical input.
   */
  private isAllowedChar(char: string): boolean {
    return /[0-9a-zA-Z+\-*/^().= ]/.test(char);
  }

  private show(): void {
    this.container.setVisible(true);
    this.trajectoryGraphics.setVisible(true);
  }

  private hide(): void {
    this.container.setVisible(false);
    this.trajectoryGraphics.setVisible(false);
    this.feedbackText.setText('');
    this.scoreText.setText('');
    this.inputText.setText('> ');
    this.clearTrajectory();
  }

  /**
   * Destroy all UI elements.
   */
  destroy(): void {
    this.destroyInputHandler();
    if (this.inputElement) {
      this.inputElement.remove();
    }
    this.cursorTimer.destroy();
    this.container.destroy();
    this.trajectoryGraphics.destroy();
  }
}
