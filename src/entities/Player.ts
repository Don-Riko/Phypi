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
  maxHP: number;
  fallDamageThreshold: number; // Minimum fall speed to take damage
  fallDamageMultiplier: number; // Damage = (speed - threshold) * multiplier
}

const DEFAULT_CONFIG: PlayerConfig = {
  speed: 200,
  jumpForce: 420,
  drag: 800,
  bounce: 0.05,
  maxEnergy: 100,
  maxHP: 10,
  fallDamageThreshold: 500, // Must fall faster than this to take damage
  fallDamageMultiplier: 0.012, // ~1HP per 83px/s over threshold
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
 * Texture keys for each emotional state (loaded PNG files).
 */
const EMOTION_TEXTURES: Record<EmotionalState, string> = {
  [EmotionalState.Normal]: 'phyp1_normal',
  [EmotionalState.Alert]: 'phyp1_alert',
  [EmotionalState.Danger]: 'phyp1_danger',
  [EmotionalState.Confused]: 'phyp1_confused',
  [EmotionalState.Success]: 'phyp1_success',
  [EmotionalState.Processing]: 'phyp1_processing',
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
  public hp: number;
  public maxHP: number;
  public isDead: boolean = false;

  // Fall damage tracking
  private wasInAir: boolean = false;
  private peakFallSpeed: number = 0;

  private scene: Phaser.Scene;
  private config: PlayerConfig;
  private screenGraphics: Phaser.GameObjects.Graphics;
  private symbolText: Phaser.GameObjects.Text;
  private emotionTimer?: Phaser.Time.TimerEvent;

  // Animation handled by Phaser spritesheet system

  constructor(scene: Phaser.Scene, x: number, y: number, config?: Partial<PlayerConfig>) {
    this.scene = scene;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.energy = this.config.maxEnergy;
    this.hp = this.config.maxHP;
    this.maxHP = this.config.maxHP;

    // Create the physics sprite (uses loaded spritesheet)
    this.sprite = scene.physics.add.sprite(x, y, 'phyp1_idle');
    this.sprite.setBounce(this.config.bounce);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDragX(this.config.drag);
    this.sprite.setDepth(10);

    // Play idle animation
    this.sprite.play('player_idle');

    // Screen overlay graphics (emotion indicator, follows sprite)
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
    this.checkFallDamage();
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
   * Changes the sprite texture to match the emotion.
   * @param state The new emotional state
   * @param duration Optional ms before reverting to Normal (0 = permanent)
   */
  setEmotion(state: EmotionalState, duration: number = 0): void {
    const prevState = this.emotionalState;
    this.emotionalState = state;

    // Clear existing timer
    if (this.emotionTimer) {
      this.emotionTimer.destroy();
      this.emotionTimer = undefined;
    }

    // Update sprite texture to match emotion
    if (state !== EmotionalState.Normal) {
      // Stop animation and show static emotion texture
      this.sprite.stop();
      const textureKey = EMOTION_TEXTURES[state];
      if (textureKey) {
        this.sprite.setTexture(textureKey);
      }
    } else if (prevState !== EmotionalState.Normal) {
      // Returning to normal — resume movement animation
      this.refreshMovementAnimation();
    }

    // Auto-revert after duration
    if (duration > 0) {
      this.emotionTimer = this.scene.time.delayedCall(duration, () => {
        this.setEmotion(EmotionalState.Normal);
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
   * Take HP damage. Returns true if player dies.
   */
  takeDamage(amount: number): boolean {
    if (this.isDead) return true;
    this.hp = Math.max(0, this.hp - amount);
    this.setEmotion(EmotionalState.Danger, 1000);

    // Camera shake on damage
    this.scene.cameras.main.shake(150, 0.005 * amount);

    // Flash red tint on hit
    this.sprite.setTint(0xff3333);
    this.scene.time.delayedCall(200, () => {
      this.sprite.clearTint();
    });

    if (this.hp <= 0) {
      this.isDead = true;
      return true;
    }
    return false;
  }

  /**
   * Heal HP (capped at max).
   */
  heal(amount: number): void {
    this.hp = Math.min(this.maxHP, this.hp + amount);
    if (amount >= 2) {
      this.setEmotion(EmotionalState.Success, 800);
    }
  }

  /**
   * Get HP as fraction (0-1).
   */
  getHPPercent(): number {
    return this.hp / this.maxHP;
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
   * Determine movement state based on physics body and update animation.
   */
  private updateMovementState(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    const prevState = this.movementState;

    if (!onGround) {
      this.movementState = body.velocity.y < 0 ? MovementState.Jumping : MovementState.Falling;
    } else if (Math.abs(body.velocity.x) > 10) {
      this.movementState = MovementState.Walking;
    } else {
      this.movementState = MovementState.Idle;
    }

    // Only update sprite animation when emotion is Normal
    // (non-Normal emotions use static texture)
    if (this.emotionalState !== EmotionalState.Normal) return;

    // Update animation only on state change
    if (prevState !== this.movementState) {
      this.refreshMovementAnimation();
    }
  }

  /**
   * Apply the correct animation based on current movement state.
   * Called when returning to Normal emotion or when movement changes.
   */
  private refreshMovementAnimation(): void {
    switch (this.movementState) {
      case MovementState.Idle:
        this.sprite.play('player_idle', true);
        break;
      case MovementState.Walking:
        this.sprite.play('player_walk', true);
        break;
      case MovementState.Jumping:
      case MovementState.Falling:
        this.sprite.play('player_jump', true);
        break;
    }
  }

  /**
   * Update the robot's visual indicators based on current emotional state.
   */
  private updateVisuals(): void {
    const x = this.sprite.x;
    const y = this.sprite.y;

    // Clear and redraw overlay
    this.screenGraphics.clear();

    // Emotion glow border around the robot
    const color = EMOTION_COLORS[this.emotionalState];
    if (this.emotionalState !== EmotionalState.Normal) {
      this.screenGraphics.lineStyle(2, color, 0.5);
      this.screenGraphics.strokeRect(x - 17, y - 17, 34, 34);
    }

    // Update symbol text position and content
    const symbol = EMOTION_SYMBOLS[this.emotionalState];
    this.symbolText.setPosition(x, y - 24);
    this.symbolText.setText(symbol);
    this.symbolText.setColor(`#${color.toString(16).padStart(6, '0')}`);
  }

  /**
   * Detect fall damage when landing after high-speed descent.
   */
  private checkFallDamage(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (!onGround) {
      this.wasInAir = true;
      // Track peak downward speed
      if (body.velocity.y > this.peakFallSpeed) {
        this.peakFallSpeed = body.velocity.y;
      }
    } else if (this.wasInAir) {
      // Just landed — check if fall was hard enough
      if (this.peakFallSpeed > this.config.fallDamageThreshold) {
        const damage = Math.round(
          (this.peakFallSpeed - this.config.fallDamageThreshold) * this.config.fallDamageMultiplier
        );
        if (damage > 0) {
          this.takeDamage(damage);
        }
      }
      this.wasInAir = false;
      this.peakFallSpeed = 0;
    }
  }

  /**
   * Idle animation is now handled by the spritesheet animation.
   */
  private updateIdleAnimation(): void {
    // Sprite-based animation handles blinking via frames.
    // No additional logic needed now that we use real sprites.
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
