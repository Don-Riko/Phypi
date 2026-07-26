import Phaser from 'phaser';
import { MathEngine, ChallengeContext, EvaluationResult } from '../math-engine';
import { EventBus, GameEvents } from '../systems/EventBus';
import { formatTutorialHint } from '../data/tutorial-hints';

export enum TerminalState {
  Closed = 'closed',
  Active = 'active',
  Processing = 'processing',
  ShowingResult = 'showing_result',
}

/**
 * TerminalUI - Bottom-1/3 terminal overlay with real-time trajectory preview.
 *
 * Layout: terminal occupies the bottom third of the screen so the player
 * character (with blue processing eyes) remains visible in the game world above.
 *
 * Live Preview: as the player types, a turquoise trajectory at 45% opacity
 * is rendered in the game world showing the projected path in real-time.
 */
export class TerminalUI {
  private scene: Phaser.Scene;
  private mathEngine: MathEngine;
  private state: TerminalState = TerminalState.Closed;
  private currentChallenge: ChallengeContext | null = null;
  private lastResult: EvaluationResult | null = null;
  private tutorialMode: boolean = false;

  // UI container (bottom 1/3)
  private container!: Phaser.GameObjects.Container;
  private background!: Phaser.GameObjects.Graphics;
  private titleText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private inputText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  // Live preview trajectory (drawn in world space)
  private previewGraphics!: Phaser.GameObjects.Graphics;

  // Input state
  private currentInput: string = '';
  private cursorBlink: boolean = true;
  private cursorTimer!: Phaser.Time.TimerEvent;

  // Layout: bottom 1/3
  private panelWidth: number;
  private panelHeight: number;
  private panelY: number;

  // Preview origin (world position of the terminal object)
  private previewOriginX: number = 0;
  private previewOriginY: number = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.mathEngine = new MathEngine();

    const { width, height } = scene.cameras.main;
    this.panelWidth = width;
    this.panelHeight = Math.floor(height / 3);
    this.panelY = height - this.panelHeight;

    this.createUI();
    this.hide();
  }

  setTutorialMode(enabled: boolean): void {
    this.tutorialMode = enabled;
  }

  /**
   * Set the world-space origin for the live trajectory preview.
   */
  setPreviewOrigin(x: number, y: number): void {
    this.previewOriginX = x;
    this.previewOriginY = y;
  }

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

  close(): void {
    if (this.state === TerminalState.Closed) return;
    this.state = TerminalState.Closed;
    this.hide();
    this.destroyInputHandler();
    this.clearPreview();
    EventBus.emit(GameEvents.TERMINAL_CLOSED, { challengeId: this.currentChallenge?.id });
  }

  isOpen(): boolean {
    return this.state !== TerminalState.Closed;
  }

  getLastResult(): EvaluationResult | null {
    return this.lastResult;
  }

  update(): void {
    if (this.state === TerminalState.Closed) return;
    this.updateCursor();
  }

  private createUI(): void {
    const { width } = this.scene.cameras.main;

    // Container positioned at the bottom 1/3
    this.container = this.scene.add.container(0, this.panelY);
    this.container.setScrollFactor(0);
    this.container.setDepth(200);

    // Background panel
    this.background = this.scene.add.graphics();
    this.drawBackground();
    this.container.add(this.background);

    // Title (top-center of panel)
    this.titleText = this.scene.add.text(width / 2, 12, '[ FUNCTION TERMINAL ]', {
      fontFamily: 'monospace', fontSize: '12px', color: '#00ff88',
    }).setOrigin(0.5, 0);
    this.container.add(this.titleText);

    // Prompt (left side)
    this.promptText = this.scene.add.text(16, 32, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#aaaacc',
      wordWrap: { width: width * 0.55 },
    }).setOrigin(0, 0);
    this.container.add(this.promptText);

    // Input line (centered-left, below prompt area)
    this.inputText = this.scene.add.text(16, this.panelHeight - 50, '> ', {
      fontFamily: 'monospace', fontSize: '14px', color: '#00ff88',
    }).setOrigin(0, 0);
    this.container.add(this.inputText);

    // Feedback (below input)
    this.feedbackText = this.scene.add.text(16, this.panelHeight - 30, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
      wordWrap: { width: width * 0.6 },
    }).setOrigin(0, 0);
    this.container.add(this.feedbackText);

    // Score (right side)
    this.scoreText = this.scene.add.text(width - 16, 36, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffaa00', align: 'right',
    }).setOrigin(1, 0);
    this.container.add(this.scoreText);

    // Hint text (bottom-right)
    this.hintText = this.scene.add.text(width - 16, this.panelHeight - 14, '[Enter] Submit  |  [Esc] Close', {
      fontFamily: 'monospace', fontSize: '9px', color: '#555577',
    }).setOrigin(1, 1);
    this.container.add(this.hintText);

    // Live preview graphics (drawn in world space, NOT scrollFactor 0)
    this.previewGraphics = this.scene.add.graphics();
    this.previewGraphics.setDepth(5);

    // Cursor blink timer
    this.cursorTimer = this.scene.time.addEvent({
      delay: 500,
      callback: () => { this.cursorBlink = !this.cursorBlink; },
      loop: true,
    });
  }

  private drawBackground(): void {
    this.background.clear();
    const w = this.panelWidth;
    const h = this.panelHeight;

    // Main panel bg
    this.background.fillStyle(0x0a0a1e, 0.92);
    this.background.fillRect(0, 0, w, h);

    // Top border glow
    this.background.lineStyle(2, 0x00ff88, 0.5);
    this.background.lineBetween(0, 0, w, 0);

    // Subtle inner border
    this.background.lineStyle(1, 0x1a3a2a, 0.4);
    this.background.strokeRect(8, 28, w - 16, h - 44);

    // Scan lines
    this.background.lineStyle(1, 0x002211, 0.12);
    for (let y = 30; y < h - 16; y += 3) {
      this.background.lineBetween(10, y, w - 10, y);
    }
  }

  private createInputHandler(): void {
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
      if (event.key === 'Enter') {
        if (this.lastResult?.goalReached) {
          this.close();
        } else {
          this.state = TerminalState.Active;
          this.currentInput = '';
          this.feedbackText.setText('');
          this.scoreText.setText('');
          this.clearPreview();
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
      this.updateLivePreview();
    } else if (event.key.length === 1 && this.isAllowedChar(event.key)) {
      this.currentInput += event.key;
      this.updateDisplay();
      this.updateLivePreview();
    }
  }

  /**
   * Real-time trajectory preview as the player types.
   * Draws in turquoise (0x00CED1) at 45% opacity in the game world.
   */
  private updateLivePreview(): void {
    this.previewGraphics.clear();
    if (!this.currentChallenge || this.currentInput.trim() === '') return;

    try {
      // Use MathEngine to evaluate and get trajectory
      const result = this.mathEngine.evaluate(this.currentInput, {
        ...this.currentChallenge,
        id: '__preview__', // Don't count as real attempt
      });

      // Undo the attempt count for preview
      this.mathEngine.resetAttempts('__preview__');

      if (!result.valid || !result.trajectory || result.trajectory.length < 2) return;

      const points = result.trajectory;
      const scale = 15;
      const ox = this.previewOriginX;
      const oy = this.previewOriginY;

      // Draw preview path in turquoise at 45% opacity
      this.previewGraphics.lineStyle(2.5, 0x00CED1, 0.45);
      this.previewGraphics.beginPath();

      for (let i = 0; i < points.length; i++) {
        const wx = ox + points[i].x * scale;
        const wy = oy - points[i].y * scale; // Y inverted
        if (i === 0) {
          this.previewGraphics.moveTo(wx, wy);
        } else {
          this.previewGraphics.lineTo(wx, wy);
        }
      }
      this.previewGraphics.strokePath();

      // Draw dots along the preview path
      this.previewGraphics.fillStyle(0x00CED1, 0.35);
      const step = Math.max(1, Math.floor(points.length / 8));
      for (let i = 0; i < points.length; i += step) {
        const wx = ox + points[i].x * scale;
        const wy = oy - points[i].y * scale;
        this.previewGraphics.fillCircle(wx, wy, 3);
      }

      // Draw target markers
      if (this.currentChallenge.targetPoints) {
        this.previewGraphics.fillStyle(0xff4444, 0.6);
        for (const t of this.currentChallenge.targetPoints) {
          const tx = ox + t.x * scale;
          const ty = oy - t.y * scale;
          this.previewGraphics.fillCircle(tx, ty, 5);
          this.previewGraphics.lineStyle(1, 0xff4444, 0.4);
          this.previewGraphics.strokeCircle(tx, ty, 8);
        }
      }
    } catch {
      // Expression not valid yet — no preview (silent)
    }
  }

  private submitExpression(): void {
    if (!this.currentChallenge || this.currentInput.trim() === '') return;

    this.state = TerminalState.Processing;
    this.updateDisplay();

    this.scene.time.delayedCall(300, () => {
      const result = this.mathEngine.evaluate(this.currentInput, this.currentChallenge!);
      this.lastResult = result;
      this.state = TerminalState.ShowingResult;
      this.showResult(result);

      if (result.goalReached) {
        EventBus.emit(GameEvents.SOLUTION_VALID, { challengeId: this.currentChallenge!.id, result });
      } else {
        EventBus.emit(GameEvents.SOLUTION_FAILED, { challengeId: this.currentChallenge!.id, result });
      }
    });
  }

  private showResult(result: EvaluationResult): void {
    const colorMap = { success: '#00ff66', partial: '#ffaa00', hint: '#4488ff', error: '#ff4444' };
    const color = colorMap[result.feedback.type];
    this.feedbackText.setColor(color);
    let msg = result.feedback.message;
    if (result.feedback.details) msg += '  —  ' + result.feedback.details;
    this.feedbackText.setText(msg);

    if (result.valid && result.score.overall > 0) {
      this.scoreText.setText(
        `Accuracy: ${result.score.accuracy}%  |  Efficiency: ${result.score.efficiency}%  |  ` +
        `Creativity: ${result.score.creativity}%  |  Overall: ${result.score.overall}%`
      );
    }

    // Show confirmed trajectory in full green
    if (result.trajectory && result.trajectory.length > 0) {
      this.drawConfirmedTrajectory(result.trajectory);
    }

    if (result.goalReached) {
      this.hintText.setText('[Enter] Complete  |  [Esc] Close');
      this.hintText.setColor('#00ff88');
    } else {
      this.hintText.setText('[Enter] Try Again  |  [Esc] Close');
      this.hintText.setColor('#ffaa00');
    }
  }

  /**
   * Draw the confirmed (submitted) trajectory in solid green.
   */
  private drawConfirmedTrajectory(points: Array<{ x: number; y: number }>): void {
    this.previewGraphics.clear();
    const scale = 15;
    const ox = this.previewOriginX;
    const oy = this.previewOriginY;

    // Solid path
    this.previewGraphics.lineStyle(3, 0x00ff88, 0.85);
    this.previewGraphics.beginPath();
    for (let i = 0; i < points.length; i++) {
      const wx = ox + points[i].x * scale;
      const wy = oy - points[i].y * scale;
      if (i === 0) this.previewGraphics.moveTo(wx, wy);
      else this.previewGraphics.lineTo(wx, wy);
    }
    this.previewGraphics.strokePath();

    // Endpoint marker
    const last = points[points.length - 1];
    this.previewGraphics.fillStyle(0x00ff88, 0.9);
    this.previewGraphics.fillCircle(ox + last.x * scale, oy - last.y * scale, 5);

    // Target markers
    if (this.currentChallenge?.targetPoints) {
      this.previewGraphics.fillStyle(0xff4444, 0.8);
      for (const t of this.currentChallenge.targetPoints) {
        this.previewGraphics.fillCircle(ox + t.x * scale, oy - t.y * scale, 5);
      }
    }
  }

  private clearPreview(): void {
    this.previewGraphics.clear();
  }

  private updateDisplay(): void {
    if (!this.currentChallenge) return;

    let prompt = `Objective: ${this.currentChallenge.objective}\n` +
      `Concept: ${this.currentChallenge.concept}  |  Allowed: ${this.currentChallenge.allowedOperations.join(' ')}`;

    if (this.tutorialMode) {
      const hint = formatTutorialHint(this.currentChallenge.id);
      if (hint) prompt += '\n\n' + hint;
    }
    this.promptText.setText(prompt);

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

  private isAllowedChar(char: string): boolean {
    return /[0-9a-zA-Z+\-*/^().= ]/.test(char);
  }

  private show(): void {
    this.container.setVisible(true);
    this.previewGraphics.setVisible(true);
  }

  private hide(): void {
    this.container.setVisible(false);
    this.previewGraphics.setVisible(false);
    this.feedbackText.setText('');
    this.scoreText.setText('');
    this.inputText.setText('> ');
    this.clearPreview();
  }

  destroy(): void {
    this.destroyInputHandler();
    this.cursorTimer.destroy();
    this.container.destroy();
    this.previewGraphics.destroy();
  }
}
