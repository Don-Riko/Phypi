import Phaser from 'phaser';

/**
 * Dialogue message definition.
 */
export interface DialogueMessage {
  speaker: string;        // Name displayed
  text: string;           // Message content
  side: 'left' | 'right'; // left = sender/NPC, right = Phy-P1 response
  avatarKey?: string;     // Texture key for avatar (optional, uses default)
}

/**
 * DialogueBox - Bottom-screen dialogue system with avatars.
 *
 * Layout (sender - left side):
 * ┌────────┬────────────────────────────────────┐
 * │ AVATAR │  Message text with typewriter...    │
 * │        │                                     │
 * │ Name   │                           [▼]      │
 * └────────┴────────────────────────────────────┘
 *
 * Layout (receiver - right side):
 * ┌────────────────────────────────────┬────────┐
 * │  Message text with typewriter...   │  Name  │
 * │                                    │ AVATAR │
 * │                           [▼]     │        │
 * └────────────────────────────────────┴────────┘
 *
 * Features:
 * - Typewriter text animation with sound
 * - Avatar display with name label
 * - Auto-advance or manual (press key)
 * - Queue multiple messages
 */
export class DialogueBox {
  private scene: Phaser.Scene;
  private container!: Phaser.GameObjects.Container;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private avatarGraphics!: Phaser.GameObjects.Graphics;
  private nameText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private advanceIndicator!: Phaser.GameObjects.Text;

  private isVisible: boolean = false;
  private isTyping: boolean = false;
  private messageQueue: DialogueMessage[] = [];
  private currentMessage: DialogueMessage | null = null;
  private fullText: string = '';
  private displayedChars: number = 0;
  private typeTimer: Phaser.Time.TimerEvent | null = null;
  private onCompleteCallback: (() => void) | null = null;

  // Layout
  private readonly BOX_W: number;
  private readonly BOX_H = 100;
  private readonly AVATAR_SIZE = 48;
  private readonly PADDING = 12;
  private readonly BOX_Y: number;

  // Typing config
  private readonly CHAR_DELAY = 30; // ms per character
  private readonly SOUND_INTERVAL = 3; // play sound every N chars

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const { width, height } = scene.cameras.main;
    this.BOX_W = width - 24;
    this.BOX_Y = height - this.BOX_H - 12;

    this.createUI();
    this.hide();
  }

  /**
   * Show a sequence of dialogue messages.
   * @param messages Array of messages to display in order
   * @param onComplete Callback when all messages are dismissed
   */
  showDialogue(messages: DialogueMessage[], onComplete?: () => void): void {
    this.messageQueue = [...messages];
    this.onCompleteCallback = onComplete ?? null;
    this.showNext();
  }

  /**
   * Show a single message.
   */
  showMessage(message: DialogueMessage, onComplete?: () => void): void {
    this.showDialogue([message], onComplete);
  }

  /**
   * Check if dialogue is currently active.
   */
  isActive(): boolean {
    return this.isVisible;
  }

  /**
   * Advance to next message or complete current typing.
   * Call this when player presses action key.
   */
  advance(): void {
    if (!this.isVisible) return;

    if (this.isTyping) {
      // Skip to full text
      this.completeTyping();
    } else {
      // Show next message or close
      this.showNext();
    }
  }

  /**
   * Force close the dialogue.
   */
  close(): void {
    this.messageQueue = [];
    this.currentMessage = null;
    this.hide();
    if (this.typeTimer) {
      this.typeTimer.destroy();
      this.typeTimer = null;
    }
  }

  // ═══════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════

  private createUI(): void {
    const { width } = this.scene.cameras.main;
    const x = (width - this.BOX_W) / 2;

    this.container = this.scene.add.container(x, this.BOX_Y);
    this.container.setScrollFactor(0).setDepth(250);

    // Background
    this.bgGraphics = this.scene.add.graphics();
    this.container.add(this.bgGraphics);

    // Avatar area
    this.avatarGraphics = this.scene.add.graphics();
    this.container.add(this.avatarGraphics);

    // Name label
    this.nameText = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#00ff88',
    });
    this.container.add(this.nameText);

    // Message text
    this.messageText = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#eeeeff',
      wordWrap: { width: this.BOX_W - this.AVATAR_SIZE - this.PADDING * 4 },
      lineSpacing: 3,
    });
    this.container.add(this.messageText);

    // Advance indicator (▼ blinking)
    this.advanceIndicator = this.scene.add.text(this.BOX_W - 20, this.BOX_H - 16, '▼', {
      fontFamily: 'monospace', fontSize: '10px', color: '#00ff88',
    }).setOrigin(0.5);
    this.advanceIndicator.setVisible(false);
    this.container.add(this.advanceIndicator);

    // Blink animation for indicator
    this.scene.tweens.add({
      targets: this.advanceIndicator,
      alpha: { from: 1, to: 0.2 },
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Input handler for advancing dialogue
    this.scene.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.scene.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.scene.input.keyboard?.on('keydown-E', () => this.advance());
  }

  private showNext(): void {
    if (this.messageQueue.length === 0) {
      this.hide();
      if (this.onCompleteCallback) {
        this.onCompleteCallback();
        this.onCompleteCallback = null;
      }
      return;
    }

    this.currentMessage = this.messageQueue.shift()!;
    this.show();
    this.layoutMessage(this.currentMessage);
    this.startTyping(this.currentMessage.text);
  }

  private layoutMessage(msg: DialogueMessage): void {
    this.bgGraphics.clear();
    this.avatarGraphics.clear();

    // Draw box background
    this.bgGraphics.fillStyle(0x080818, 0.92);
    this.bgGraphics.fillRoundedRect(0, 0, this.BOX_W, this.BOX_H, 6);
    this.bgGraphics.lineStyle(1, 0x3a3a5a, 0.6);
    this.bgGraphics.strokeRoundedRect(0, 0, this.BOX_W, this.BOX_H, 6);

    if (msg.side === 'left') {
      // ── SENDER (left avatar) ──
      // Avatar border
      this.bgGraphics.lineStyle(2, 0x00ff88, 0.6);
      this.bgGraphics.strokeRect(this.PADDING - 1, this.PADDING - 1, this.AVATAR_SIZE + 2, this.AVATAR_SIZE + 2);

      // Draw avatar
      this.drawAvatar(this.PADDING, this.PADDING, msg.speaker);

      // Name below avatar
      this.nameText.setPosition(this.PADDING + this.AVATAR_SIZE / 2, this.PADDING + this.AVATAR_SIZE + 4);
      this.nameText.setOrigin(0.5, 0);
      this.nameText.setText(msg.speaker);
      this.nameText.setColor('#00ff88');

      // Message to the right of avatar
      this.messageText.setPosition(this.PADDING * 2 + this.AVATAR_SIZE + 8, this.PADDING + 2);

      // Accent line on left
      this.bgGraphics.fillStyle(0x00ff88, 0.3);
      this.bgGraphics.fillRect(0, 0, 3, this.BOX_H);

    } else {
      // ── RECEIVER (right avatar) ──
      const avatarX = this.BOX_W - this.PADDING - this.AVATAR_SIZE;

      // Avatar border
      this.bgGraphics.lineStyle(2, 0x4488ff, 0.6);
      this.bgGraphics.strokeRect(avatarX - 1, this.PADDING - 1, this.AVATAR_SIZE + 2, this.AVATAR_SIZE + 2);

      // Draw avatar
      this.drawAvatar(avatarX, this.PADDING, msg.speaker);

      // Name above avatar
      this.nameText.setPosition(avatarX + this.AVATAR_SIZE / 2, this.PADDING - 12);
      this.nameText.setOrigin(0.5, 1);
      this.nameText.setText(msg.speaker);
      this.nameText.setColor('#4488ff');

      // Message to the left of avatar
      this.messageText.setPosition(this.PADDING + 8, this.PADDING + 2);

      // Accent line on right
      this.bgGraphics.fillStyle(0x4488ff, 0.3);
      this.bgGraphics.fillRect(this.BOX_W - 3, 0, 3, this.BOX_H);
    }
  }

  private drawAvatar(x: number, y: number, speaker: string): void {
    const g = this.avatarGraphics;
    const s = this.AVATAR_SIZE;

    if (speaker.toLowerCase().includes('phy') || speaker.toLowerCase().includes('robot')) {
      // Phy-P1 avatar (cube robot)
      g.fillStyle(0x4a4a6a, 1);
      g.fillRect(x + 4, y + 4, s - 8, s - 8);
      g.fillStyle(0x000000, 1);
      g.fillRect(x + 8, y + 8, s - 16, (s - 16) * 0.5);
      // Eyes (blue for processing)
      g.fillStyle(0x4488ff, 1);
      g.fillRect(x + 12, y + 12, 6, 6);
      g.fillRect(x + s - 18, y + 12, 6, 6);
      // Antenna
      g.fillStyle(0x8a8aba, 1);
      g.fillRect(x + s / 2 - 1, y + 1, 2, 5);
    } else if (speaker.toLowerCase().includes('wizard') || speaker.toLowerCase().includes('mago')) {
      // Wizard avatar
      g.fillStyle(0x5020a0, 1);
      g.fillRect(x + 8, y + 16, s - 16, s - 20);
      // Hat
      g.fillStyle(0x8030d0, 1);
      g.fillRect(x + 10, y + 6, s - 20, 14);
      g.fillRect(x + 14, y + 2, s - 28, 8);
      // Hat band
      g.fillStyle(0xffcc00, 1);
      g.fillRect(x + 10, y + 16, s - 20, 3);
      // Eyes
      g.fillStyle(0xff4444, 1);
      g.fillRect(x + 14, y + 22, 4, 4);
      g.fillRect(x + s - 18, y + 22, 4, 4);
    } else if (speaker.toLowerCase().includes('drone')) {
      // Drone avatar (wide body, green eyes, turbines)
      g.fillStyle(0x3a3a5a, 1);
      g.fillRect(x + 4, y + 12, s - 8, s / 2 - 4);
      // Screen
      g.fillStyle(0x000000, 1);
      g.fillRect(x + 12, y + 14, s - 24, s / 2 - 10);
      // Green blinking eyes
      g.fillStyle(0x00ff66, 1);
      g.fillRect(x + 15, y + 18, 4, 4);
      g.fillRect(x + s - 19, y + 18, 4, 4);
      // Turbine fire
      g.fillStyle(0xff8800, 0.8);
      g.fillRect(x + 6, y + 12 + s / 2 - 4, 4, 5);
      g.fillRect(x + s - 10, y + 12 + s / 2 - 4, 4, 5);
      // Label
      g.fillStyle(0x00ff66, 0.3);
      g.fillRect(x + 4, y + 10, s - 8, 2);
    } else {
      // Generic NPC avatar (transmission/system)
      g.fillStyle(0x1a2a3a, 1);
      g.fillRect(x + 4, y + 4, s - 8, s - 8);
      g.lineStyle(1, 0x00ff88, 0.5);
      g.strokeRect(x + 4, y + 4, s - 8, s - 8);
      // Signal waves
      g.lineStyle(1, 0x00ff88, 0.6);
      g.strokeCircle(x + s / 2, y + s / 2, 8);
      g.strokeCircle(x + s / 2, y + s / 2, 14);
      g.fillStyle(0x00ff88, 1);
      g.fillCircle(x + s / 2, y + s / 2, 3);
    }
  }

  // ═══════════════════════════════════════════
  // TYPEWRITER EFFECT + SOUND
  // ═══════════════════════════════════════════

  private startTyping(text: string): void {
    this.fullText = text;
    this.displayedChars = 0;
    this.isTyping = true;
    this.messageText.setText('');
    this.advanceIndicator.setVisible(false);

    this.typeTimer = this.scene.time.addEvent({
      delay: this.CHAR_DELAY,
      callback: () => this.typeNextChar(),
      loop: true,
    });
  }

  private typeNextChar(): void {
    if (this.displayedChars >= this.fullText.length) {
      this.completeTyping();
      return;
    }

    this.displayedChars++;
    this.messageText.setText(this.fullText.substring(0, this.displayedChars));

    // Play typing sound every N characters
    if (this.displayedChars % this.SOUND_INTERVAL === 0) {
      this.playTypeSound();
    }
  }

  private completeTyping(): void {
    this.isTyping = false;
    this.messageText.setText(this.fullText);
    this.advanceIndicator.setVisible(true);

    if (this.typeTimer) {
      this.typeTimer.destroy();
      this.typeTimer = null;
    }
  }

  /**
   * Play a subtle typing blip sound.
   * Uses Web Audio for a quick synthesized tone (no audio file needed).
   */
  private playTypeSound(): void {
    // Use Phaser's sound system if audio context exists
    const soundManager = this.scene.sound;
    if (!soundManager || !('context' in soundManager)) return;

    try {
      const ctx = (soundManager as Phaser.Sound.WebAudioSoundManager).context;
      if (!ctx || ctx.state === 'closed') return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      // Short high-pitched blip
      const isLeft = this.currentMessage?.side === 'left';
      osc.frequency.value = isLeft ? 800 + Math.random() * 200 : 600 + Math.random() * 150;
      osc.type = 'square';

      gain.gain.value = 0.03; // Very quiet
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.04);
    } catch {
      // Audio not available — silent
    }
  }

  // ═══════════════════════════════════════════
  // VISIBILITY
  // ═══════════════════════════════════════════

  private show(): void {
    this.isVisible = true;
    this.container.setVisible(true);
  }

  private hide(): void {
    this.isVisible = false;
    this.container.setVisible(false);
    this.advanceIndicator.setVisible(false);
  }

  destroy(): void {
    if (this.typeTimer) this.typeTimer.destroy();
    this.container.destroy();
  }
}
