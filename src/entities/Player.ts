import Phaser from 'phaser';

/**
 * Emotional states for Phy-P1's screen display.
 * Each state maps to a color and symbol per the design system.
 */
export enum EmotionalState {
  Normal = 'normal',       // White - Exploration
  Alert = 'alert',         // Yellow - Something requires attention (!)
  Danger = 'danger',       // Red - Risk or failure (*)
  Confused = 'confused',   // Orange - Does not understand (?)
  Success = 'success',     // Green - Solution found (+)
  Processing = 'processing', // Blue - Calculating (spinner)
}

/**
 * Movement states for animation control.
 */
export enum MovementState {
  Idle = 'idle',
  Walking = 'walking',
  Jumping = 'jumping',
  Falling = 'falling',
}

/**
 * Player movement configuration.
 * Externalized for easy tuning without touching logic.
 */
export interface PlayerConfig {
  speed: number;
  jumpForce: number;
  drag: number;
  bounce: number;
  maxEnergy: number;
}

const DEFAULT_CONFIG: PlayerConfig = {
  speed: 200,
  jumpForce: 420,
  drag: 800,
  bounce: 0.05,
  maxEnergy: 100,
};

/**
 * Color mapping for emotional states (used for the robot's screen).
 */
const EMOTION_COLORS: Record<EmotionalState, number> = {
  [EmotionalState.Normal]: 0xffffff,
  [EmotionalState.Alert]: 0xffff00,
  [EmotionalState.Danger]: 0xff3333,
  [EmotionalState.Confused]: 0xff8800,
  [EmotionalState.Success]: 0x00ff66,
  [EmotionalState.Processing]: 0x4488ff,
};

/**
 * Symbol mapping for emotional states.
 */
const EMOTION_SYMBOLS: Record<EmotionalState, string> = {
  [EmotionalState.Normal]: '',
  [EmotionalState.Alert]: '!',
  [EmotionalState.Danger]: '*',
  [EmotionalState.Confused]: '?',
  [EmotionalState.Success]: '+',
  [EmotionalState.Processing]: '...',
};

/**
 * Player - Main character entity for Phy-P1.
 * A cube-shaped robot with emotional display screen and physics-based movement.
 *
 * Responsibilities:
 * - Movement and physics
 * - State management (movement + emotional)
 * - Visual feedback through screen color/symbol
 * - Energy system
 */
export class Player {
  public sprite: Phaser.Physics.Arcade.Sprite;
  public emotionalState: EmotionalState = EmotionalState.Normal;
  public movementState: MovementState = MovementState.Idle;
  public energy: number;

  private scene: Phaser.Scene;
  private config: PlayerConfig;
  private screenGraphics: Phaser.GameObjects.Graphics;
  private symbolText: Phaser.GameObjects.Text;
  private emotionTimer?: Phaser.Time.TimerEvent;

  // Idle animation timer
  private blinkTimer: number = 0;
  private isBlinking: boolean = false;

  constructor(scene: Phaser.Scene, x: number, y: number, config?: Partial<PlayerConfig>) {
    this.scene = scene;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.energy = this.config.maxEnergy;

    // Create the physics sprite
    this.sprite = scene.physics.add.sprite(x, y, 'player');
    this.sprite.setBounce(this.config.bounce);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDragX(this.config.drag);
    this.sprite.setDepth(10);

    // Screen overlay graphics (follows sprite)
    this.screenGraphics = scene.add.graphics();
    this.screenGraphics.setDepth(11);

    // Emotion symbol text (follows sprite)
    this.symbolText = scene.add.text(x, y - 24, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(12);

    // Initial render
    this.updateVisuals();
  }

  /**
   * Update player state each frame.
   * Called from the scene's update loop.
   */
  update(): void {
    this.updateMovementState();
    this.updateVisuals();
    this.updateIdleAnimation();
  }

  /**
   * Move player left.
   */
  moveLeft(): void {
    this.sprite.setVelocityX(-this.config.speed);
    this.sprite.setFlipX(true);
  }

  /**
   * Move player right.
   */
  moveRight(): void {
    this.sprite.setVelocityX(this.config.speed);
    this.sprite.setFlipX(false);
  }

  /**
   * Attempt a jump. Only succeeds if grounded.
   * Returns true if jump was executed.
   */
  jump(): boolean {
    if (this.isGrounded()) {
      this.sprite.setVelocityY(-this.config.jumpForce);
      return true;
    }
    return false;
  }

  /**
   * Check if player is on the ground.
   */
  isGrounded(): boolean {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    return body.blocked.down || body.touching.down;
  }

  /**
   * Set the emotional state with optional auto-revert duration.
   * @param state The new emotional state
   * @param duration Optional ms before reverting to Normal (0 = permanent)
   */
  setEmotion(state: EmotionalState, duration: number = 0): void {
    this.emotionalState = state;

    // Clear existing timer
    if (this.emotionTimer) {
      this.emotionTimer.destroy();
      this.emotionTimer = undefined;
    }

    // Auto-revert after duration
    if (duration > 0) {
      this.emotionTimer = this.scene.time.delayedCall(duration, () => {
        this.emotionalState = EmotionalState.Normal;
      });
    }
  }

  /**
   * Consume energy. Returns false if insufficient energy.
   */
  consumeEnergy(amount: number): boolean {
    if (this.energy < amount) {
      this.setEmotion(EmotionalState.Danger, 1500);
      return false;
    }
    this.energy -= amount;
    return true;
  }

  /**
   * Restore energy (capped at max).
   */
  restoreEnergy(amount: number): void {
    this.energy = Math.min(this.config.maxEnergy, this.energy + amount);
    this.setEmotion(EmotionalState.Success, 1000);
  }

  /**
   * Get current energy percentage (0-1).
   */
  getEnergyPercent(): number {
    return this.energy / this.config.maxEnergy;
  }

  /**
   * Get the emotional color value for external use.
   */
  getEmotionColor(): number {
    return EMOTION_COLORS[this.emotionalState];
  }

  /**
   * Determine movement state based on physics body.
   */
  private updateMovementState(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (!onGround) {
      this.movementState = body.velocity.y < 0 ? MovementState.Jumping : MovementState.Falling;
    } else if (Math.abs(body.velocity.x) > 10) {
      this.movementState = MovementState.Walking;
    } else {
      this.movementState = MovementState.Idle;
    }
  }

  /**
   * Update the robot's screen display based on current state.
   */
  private updateVisuals(): void {
    const x = this.sprite.x;
    const y = this.sprite.y;

    // Clear and redraw screen overlay
    this.screenGraphics.clear();

    // Robot body outline glow based on emotion
    const color = EMOTION_COLORS[this.emotionalState];
    this.screenGraphics.lineStyle(1, color, 0.6);
    this.screenGraphics.strokeRect(x - 16, y - 16, 32, 32);

    // Screen area (inner display)
    this.screenGraphics.fillStyle(0x000000, 0.8);
    this.screenGraphics.fillRect(x - 12, y - 12, 24, 14);

    // Eyes with emotion color
    if (!this.isBlinking) {
      this.screenGraphics.fillStyle(color, 1);
      this.screenGraphics.fillRect(x - 8, y - 8, 5, 5);
      this.screenGraphics.fillRect(x + 3, y - 8, 5, 5);
    } else {
      // Blinking - thin line
      this.screenGraphics.fillStyle(color, 1);
      this.screenGraphics.fillRect(x - 8, y - 6, 5, 2);
      this.screenGraphics.fillRect(x + 3, y - 6, 5, 2);
    }

    // Update symbol text position and content
    const symbol = EMOTION_SYMBOLS[this.emotionalState];
    this.symbolText.setPosition(x, y - 24);
    this.symbolText.setText(symbol);
    this.symbolText.setColor(`#${color.toString(16).padStart(6, '0')}`);
  }

  /**
   * Simple idle animation: periodic blinking.
   */
  private updateIdleAnimation(): void {
    if (this.movementState === MovementState.Idle) {
      this.blinkTimer += this.scene.game.loop.delta;
      if (this.blinkTimer > 3000) {
        this.isBlinking = true;
        this.scene.time.delayedCall(150, () => {
          this.isBlinking = false;
        });
        this.blinkTimer = 0;
      }
    } else {
      this.blinkTimer = 0;
      this.isBlinking = false;
    }
  }

  /**
   * Clean up resources.
   */
  destroy(): void {
    this.screenGraphics.destroy();
    this.symbolText.destroy();
    this.sprite.destroy();
    if (this.emotionTimer) {
      this.emotionTimer.destroy();
    }
  }
}
