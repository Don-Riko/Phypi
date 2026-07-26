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
 * TerminalUI - Bottom-1/3 retro terminal with separated output/input areas.
 *
 * Layout (bottom 1/3 of screen):
 * ┌──────────────────────────────────────────┐
 * │ RESPONSE AREA (objective + feedback)     │
 * ├──────────────────────────────────────────┤
 * │ INPUT AREA (> expression█)               │
 * │ [Enter] Submit | [Tab] Close             │
 * └──────────────────────────────────────────┘
 *
 * Tutorial hints appear in a separate floating panel (top-right)
 * so they never overlap terminal content.
 *
 * Close key: [Tab] (Esc is reserved for pause menu)
 */
export class TerminalUI {
  private scene: Phaser.Scene;
  private mathEngine: MathEngine;
  private state: TerminalState = TerminalState.Closed;
  private currentChallenge: ChallengeContext | null = null;
  private lastResult: EvaluationResult | null = null;
  private tutorialMode: boolean = false;

  // Main terminal container (bottom 1/3)
  private container!: Phaser.GameObjects.Container;
  private bgGraphics!: Phaser.GameObjects.Graphics;

  // Response area elements
  private responseLabel!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;

  // Input area elements
  private inputLabel!: Phaser.GameObjects.Text;
  private inputText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;

  // Tutorial hint panel (separate floating panel, top-right)
  private hintContainer!: Phaser.GameObjects.Container;
  private hintBg!: Phaser.GameObjects.Graphics;
  private hintTitle!: Phaser.GameObjects.Text;
  private hintBody!: Phaser.GameObjects.Text;

  // Live preview (world space)
  private previewGraphics!: Phaser.GameObjects.Graphics;

  // State
  private currentInput: string = '';
  private cursorBlink: boolean = true;
  private cursorTimer!: Phaser.Time.TimerEvent;

  // Layout
  private panelW: number;
  private panelH: number;
  private panelY: number;
  private responseH: number;
  private inputH: number;

  // Preview origin
  private previewOriginX: number = 0;
  private previewOriginY: number = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.mathEngine = new MathEngine();

    const { width, height } = scene.cameras.main;
    this.panelW = width;
    this.panelH = Math.floor(height * 0.22); // Compact: ~22% of screen
    this.panelY = height - this.panelH;
    this.responseH = Math.floor(this.panelH * 0.55);
    this.inputH = this.panelH - this.responseH;

    this.createTerminal();
    this.createHintPanel();
    this.createPreviewGraphics();
    this.hide();
  }

  setTutorialMode(enabled: boolean): void {
    this.tutorialMode = enabled;
  }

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
    this.refreshDisplay();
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

  isOpen(): boolean { return this.state !== TerminalState.Closed; }
  getLastResult(): EvaluationResult | null { return this.lastResult; }

  update(): void {
    if (this.state === TerminalState.Closed) return;
    this.updateCursor();
  }

  // ═══════════════════════════════════════════
  // UI CREATION
  // ═══════════════════════════════════════════

  private createTerminal(): void {
    const w = this.panelW;

    this.container = this.scene.add.container(0, this.panelY);
    this.container.setScrollFactor(0).setDepth(200);

    // Background
    this.bgGraphics = this.scene.add.graphics();
    this.drawTerminalBg();
    this.container.add(this.bgGraphics);

    // ── RESPONSE AREA (top portion) ──
    this.responseLabel = this.scene.add.text(14, 4, ' OUTPUT ', {
      fontFamily: 'monospace', fontSize: '8px', color: '#00ff88',
      backgroundColor: '#080814',
    });
    this.container.add(this.responseLabel);

    this.objectiveText = this.scene.add.text(14, 16, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#88aacc',
      wordWrap: { width: w - 28 },
    });
    this.container.add(this.objectiveText);

    this.feedbackText = this.scene.add.text(14, 36, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#ffffff',
      wordWrap: { width: w * 0.6 },
    });
    this.container.add(this.feedbackText);

    this.scoreText = this.scene.add.text(w - 14, 36, '', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffaa00',
      align: 'right',
    }).setOrigin(1, 0);
    this.container.add(this.scoreText);

    // ── INPUT AREA (bottom portion) ──
    this.inputLabel = this.scene.add.text(14, this.responseH - 2, ' INPUT ', {
      fontFamily: 'monospace', fontSize: '8px', color: '#4488ff',
      backgroundColor: '#080814',
    });
    this.container.add(this.inputLabel);

    this.inputText = this.scene.add.text(14, this.responseH + 10, '> ', {
      fontFamily: 'monospace', fontSize: '13px', color: '#00ff88',
    });
    this.container.add(this.inputText);

    this.controlsText = this.scene.add.text(w - 14, this.panelH - 4, '[Enter] Submit  |  [Tab] Close', {
      fontFamily: 'monospace', fontSize: '8px', color: '#444466',
    }).setOrigin(1, 1);
    this.container.add(this.controlsText);

    // Cursor timer
    this.cursorTimer = this.scene.time.addEvent({
      delay: 500,
      callback: () => { this.cursorBlink = !this.cursorBlink; },
      loop: true,
    });
  }

  private drawTerminalBg(): void {
    const g = this.bgGraphics;
    const w = this.panelW;
    g.clear();

    // Main background
    g.fillStyle(0x080814, 0.94);
    g.fillRect(0, 0, w, this.panelH);

    // Top glow line
    g.lineStyle(2, 0x00ff88, 0.4);
    g.lineBetween(0, 1, w, 1);

    // Response area border
    g.lineStyle(1, 0x1a3a2a, 0.4);
    g.strokeRect(8, 12, w - 16, this.responseH - 16);

    // Separator between response and input
    g.lineStyle(1, 0x4488ff, 0.25);
    g.lineBetween(8, this.responseH + 2, w - 8, this.responseH + 2);

    // Input area border
    g.lineStyle(1, 0x1a2a3a, 0.4);
    g.strokeRect(8, this.responseH + 4, w - 16, this.inputH - 10);

    // Scan lines (response area only, subtle)
    g.lineStyle(1, 0x001a11, 0.06);
    for (let y = 14; y < this.responseH - 4; y += 3) {
      g.lineBetween(12, y, w - 12, y);
    }
  }

  private createHintPanel(): void {
    const { width } = this.scene.cameras.main;
    const hintW = 240;
    const hintH = 140;
    const hintX = width - hintW - 12;
    const hintY = this.panelY - hintH - 10; // Above the terminal

    this.hintContainer = this.scene.add.container(hintX, hintY);
    this.hintContainer.setScrollFactor(0).setDepth(199);

    this.hintBg = this.scene.add.graphics();
    this.hintBg.fillStyle(0x0a0a2e, 0.9);
    this.hintBg.fillRoundedRect(0, 0, hintW, hintH, 6);
    this.hintBg.lineStyle(1, 0xffaa00, 0.5);
    this.hintBg.strokeRoundedRect(0, 0, hintW, hintH, 6);
    this.hintContainer.add(this.hintBg);

    this.hintTitle = this.scene.add.text(hintW / 2, 8, '💡 HINT', {
      fontFamily: 'monospace', fontSize: '9px', color: '#ffaa00',
    }).setOrigin(0.5, 0);
    this.hintContainer.add(this.hintTitle);

    this.hintBody = this.scene.add.text(10, 26, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#ccccaa',
      wordWrap: { width: hintW - 20 }, lineSpacing: 2,
    });
    this.hintContainer.add(this.hintBody);
  }

  private createPreviewGraphics(): void {
    this.previewGraphics = this.scene.add.graphics();
    this.previewGraphics.setDepth(5);
  }

  // ═══════════════════════════════════════════
  // INPUT HANDLING
  // ═══════════════════════════════════════════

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

    // [Tab] closes the terminal (NOT Esc — that's for pause menu)
    if (event.key === 'Tab') {
      event.preventDefault();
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
          this.refreshDisplay();
        }
      }
      return;
    }

    // Active: text input
    if (event.key === 'Enter') {
      this.submitExpression();
    } else if (event.key === 'Backspace') {
      this.currentInput = this.currentInput.slice(0, -1);
      this.refreshDisplay();
      this.updateLivePreview();
    } else if (event.key.length === 1 && this.isAllowedChar(event.key)) {
      this.currentInput += event.key;
      this.refreshDisplay();
      this.updateLivePreview();
    }
  }

  private isAllowedChar(char: string): boolean {
    return /[0-9a-zA-Z+\-*/^().= ]/.test(char);
  }

  // ═══════════════════════════════════════════
  // DISPLAY
  // ═══════════════════════════════════════════

  private refreshDisplay(): void {
    if (!this.currentChallenge) return;

    // Response area: objective + concept
    this.objectiveText.setText(
      `${this.currentChallenge.objective}\n` +
      `Concept: ${this.currentChallenge.concept}  |  Ops: ${this.currentChallenge.allowedOperations.join(' ')}`
    );

    // Input area: current expression with cursor
    const cursor = this.cursorBlink ? '█' : ' ';
    if (this.state === TerminalState.Processing) {
      this.inputText.setText('> Calculating...');
      this.inputText.setColor('#4488ff');
    } else {
      this.inputText.setText(`> ${this.currentInput}${cursor}`);
      this.inputText.setColor('#00ff88');
    }

    // Tutorial hint panel (separate window)
    this.updateHintPanel();
  }

  private updateHintPanel(): void {
    if (!this.currentChallenge) return;

    if (this.tutorialMode) {
      const hint = formatTutorialHint(this.currentChallenge.id);
      if (hint) {
        // Show compact hint: concept + one example pattern
        const lines = hint.split('\n').filter(l => l.trim().length > 0);
        // Extract just the useful parts
        const concept = lines.find(l => !l.startsWith('┌') && !l.startsWith('└') && !l.startsWith('Try') && !l.startsWith('Tip') && !l.includes('→') && l.trim().length > 4);
        const patterns = lines.filter(l => l.includes('→')).slice(0, 2);
        const tip = lines.find(l => l.startsWith('  Tip:'));

        let display = concept?.trim() ?? '';
        if (patterns.length > 0) {
          display += '\n\nTry:\n' + patterns.map(p => p.trim()).join('\n');
        }
        if (tip) {
          display += '\n\n' + tip.trim();
        }

        this.hintBody.setText(display);
        this.hintContainer.setVisible(true);
      } else {
        this.hintContainer.setVisible(false);
      }
    } else {
      this.hintContainer.setVisible(false);
    }
  }

  private updateCursor(): void {
    if (this.state === TerminalState.Active) {
      const cursor = this.cursorBlink ? '█' : ' ';
      this.inputText.setText(`> ${this.currentInput}${cursor}`);
    }
  }

  // ═══════════════════════════════════════════
  // EVALUATION & RESULTS
  // ═══════════════════════════════════════════

  private submitExpression(): void {
    if (!this.currentChallenge || this.currentInput.trim() === '') return;

    this.state = TerminalState.Processing;
    this.refreshDisplay();

    this.scene.time.delayedCall(300, () => {
      const result = this.mathEngine.evaluate(this.currentInput, this.currentChallenge!);
      this.lastResult = result;
      this.state = TerminalState.ShowingResult;
      this.showResult(result);

      if (result.goalReached) {
        EventBus.emit(GameEvents.SOLUTION_VALID, { challengeId: this.currentChallenge!.id, result });
        // Auto-close terminal after 1s on success
        this.scene.time.delayedCall(1000, () => {
          this.close();
        });
      } else {
        EventBus.emit(GameEvents.SOLUTION_FAILED, { challengeId: this.currentChallenge!.id, result });
      }
    });
  }

  private showResult(result: EvaluationResult): void {
    const colorMap = { success: '#00ff66', partial: '#ffaa00', hint: '#4488ff', error: '#ff4444' };
    this.feedbackText.setColor(colorMap[result.feedback.type]);

    let msg = result.feedback.message;
    if (result.feedback.details) msg += '\n' + result.feedback.details;
    this.feedbackText.setText(msg);

    if (result.valid && result.score.overall > 0) {
      this.scoreText.setText(
        `Accuracy:${result.score.accuracy}%\n` +
        `Efficiency:${result.score.efficiency}%\n` +
        `Creativity:${result.score.creativity}%\n` +
        `Overall:${result.score.overall}%`
      );
    }

    if (result.trajectory && result.trajectory.length > 0) {
      this.drawConfirmedTrajectory(result.trajectory);
    }

    if (result.goalReached) {
      this.controlsText.setText('[Enter] Complete  |  [Tab] Close');
      this.controlsText.setColor('#00ff88');
    } else {
      this.controlsText.setText('[Enter] Retry  |  [Tab] Close');
      this.controlsText.setColor('#ffaa00');
    }
  }

  // ═══════════════════════════════════════════
  // TRAJECTORY RENDERING
  // ═══════════════════════════════════════════

  private updateLivePreview(): void {
    this.previewGraphics.clear();
    if (!this.currentChallenge || this.currentInput.trim() === '') return;

    try {
      const result = this.mathEngine.evaluate(this.currentInput, {
        ...this.currentChallenge,
        id: '__preview__',
      });
      this.mathEngine.resetAttempts('__preview__');

      if (!result.valid || !result.trajectory || result.trajectory.length < 2) return;

      this.drawWorldTrajectory(result.trajectory, 0x00CED1, 0.45, 2.5);

      // Target markers
      if (this.currentChallenge.targetPoints) {
        this.previewGraphics.fillStyle(0xff4444, 0.5);
        for (const t of this.currentChallenge.targetPoints) {
          const tx = this.previewOriginX + t.x * 15;
          const ty = this.previewOriginY - t.y * 15;
          this.previewGraphics.fillCircle(tx, ty, 5);
          this.previewGraphics.lineStyle(1, 0xff4444, 0.3);
          this.previewGraphics.strokeCircle(tx, ty, 9);
        }
      }
    } catch {
      // Not valid yet — silent
    }
  }

  private drawConfirmedTrajectory(points: Array<{ x: number; y: number }>): void {
    this.previewGraphics.clear();
    this.drawWorldTrajectory(points, 0x00ff88, 0.85, 3);

    // Endpoint
    const last = points[points.length - 1];
    this.previewGraphics.fillStyle(0x00ff88, 0.9);
    this.previewGraphics.fillCircle(
      this.previewOriginX + last.x * 15,
      this.previewOriginY - last.y * 15,
      5
    );

    // Targets
    if (this.currentChallenge?.targetPoints) {
      this.previewGraphics.fillStyle(0xff4444, 0.8);
      for (const t of this.currentChallenge.targetPoints) {
        this.previewGraphics.fillCircle(
          this.previewOriginX + t.x * 15,
          this.previewOriginY - t.y * 15,
          5
        );
      }
    }
  }

  private drawWorldTrajectory(
    points: Array<{ x: number; y: number }>,
    color: number,
    alpha: number,
    lineWidth: number
  ): void {
    const scale = 15;
    const ox = this.previewOriginX;
    const oy = this.previewOriginY;

    this.previewGraphics.lineStyle(lineWidth, color, alpha);
    this.previewGraphics.beginPath();
    for (let i = 0; i < points.length; i++) {
      const wx = ox + points[i].x * scale;
      const wy = oy - points[i].y * scale;
      if (i === 0) this.previewGraphics.moveTo(wx, wy);
      else this.previewGraphics.lineTo(wx, wy);
    }
    this.previewGraphics.strokePath();

    // Dots
    this.previewGraphics.fillStyle(color, alpha * 0.7);
    const step = Math.max(1, Math.floor(points.length / 8));
    for (let i = 0; i < points.length; i += step) {
      const wx = ox + points[i].x * scale;
      const wy = oy - points[i].y * scale;
      this.previewGraphics.fillCircle(wx, wy, 2.5);
    }
  }

  private clearPreview(): void {
    this.previewGraphics.clear();
  }

  // ═══════════════════════════════════════════
  // VISIBILITY
  // ═══════════════════════════════════════════

  private show(): void {
    this.container.setVisible(true);
    this.previewGraphics.setVisible(true);
    // Hint panel shown only if tutorial mode
    this.updateHintPanel();
  }

  private hide(): void {
    this.container.setVisible(false);
    this.hintContainer.setVisible(false);
    this.previewGraphics.setVisible(false);
    this.feedbackText.setText('');
    this.scoreText.setText('');
    this.inputText.setText('> ');
    this.controlsText.setText('[Enter] Submit  |  [Tab] Close');
    this.controlsText.setColor('#444466');
    this.clearPreview();
  }

  destroy(): void {
    this.destroyInputHandler();
    this.cursorTimer.destroy();
    this.container.destroy();
    this.hintContainer.destroy();
    this.previewGraphics.destroy();
  }
}
