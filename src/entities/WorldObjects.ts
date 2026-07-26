import Phaser from 'phaser';

/**
 * Configuration types for world objects.
 * Data-driven design: all objects are created from configuration data.
 */

export interface PlatformConfig {
  x: number;
  y: number;
  width: number; // in tiles (32px each)
  type?: 'static' | 'moving';
  moveRange?: number;
  moveSpeed?: number;
  moveAxis?: 'x' | 'y';
}

export interface ObstacleConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  damage?: number;
  type?: 'spike' | 'energy_drain' | 'barrier';
}

export interface CheckpointConfig {
  x: number;
  y: number;
  id: string;
}

export interface TriggerZoneConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  id: string;
  eventName: string;
  once?: boolean;
  data?: Record<string, unknown>;
}

export interface InteractiveObjectConfig {
  x: number;
  y: number;
  id: string;
  type: 'terminal' | 'item' | 'npc' | 'switch';
  interactionRadius?: number;
  data?: Record<string, unknown>;
}

/**
 * PlatformFactory - Creates platform groups from configuration data.
 * Supports static and moving platforms.
 */
export class PlatformFactory {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * Create a static platform group from config array.
   */
  createStaticPlatforms(configs: PlatformConfig[]): Phaser.Physics.Arcade.StaticGroup {
    const group = this.scene.physics.add.staticGroup();

    for (const config of configs) {
      if (config.type === 'moving') continue; // Skip moving platforms here

      for (let i = 0; i < config.width; i++) {
        const tile = group.create(
          config.x + i * 32,
          config.y,
          'platform'
        ) as Phaser.Physics.Arcade.Sprite;
        tile.refreshBody();
      }
    }

    return group;
  }

  /**
   * Create moving platforms from config array.
   * Returns array of sprites that need update() calls.
   */
  createMovingPlatforms(configs: PlatformConfig[]): MovingPlatform[] {
    const movingPlatforms: MovingPlatform[] = [];

    for (const config of configs) {
      if (config.type !== 'moving') continue;

      const platform = new MovingPlatform(this.scene, config);
      movingPlatforms.push(platform);
    }

    return movingPlatforms;
  }
}

/**
 * MovingPlatform - A platform that oscillates along an axis.
 */
export class MovingPlatform {
  public sprite: Phaser.Physics.Arcade.Image;
  private startX: number;
  private startY: number;
  private range: number;
  private speed: number;
  private axis: 'x' | 'y';
  private direction: number = 1;

  constructor(scene: Phaser.Scene, config: PlatformConfig) {
    this.startX = config.x;
    this.startY = config.y;
    this.range = config.moveRange ?? 100;
    this.speed = config.moveSpeed ?? 50;
    this.axis = config.moveAxis ?? 'x';

    // Create a wider platform sprite
    const graphics = scene.make.graphics({ x: 0, y: 0 });
    graphics.fillStyle(0x6a6a9a, 1);
    graphics.fillRect(0, 0, config.width * 32, 16);
    graphics.lineStyle(1, 0x8a8aba, 1);
    graphics.strokeRect(0, 0, config.width * 32, 16);
    // Moving indicator arrows
    graphics.fillStyle(0xaaaacc, 0.6);
    if (this.axis === 'x') {
      graphics.fillTriangle(4, 8, 10, 4, 10, 12);
      graphics.fillTriangle(config.width * 32 - 4, 8, config.width * 32 - 10, 4, config.width * 32 - 10, 12);
    } else {
      graphics.fillTriangle(config.width * 16, 2, config.width * 16 - 4, 8, config.width * 16 + 4, 8);
      graphics.fillTriangle(config.width * 16, 14, config.width * 16 - 4, 8, config.width * 16 + 4, 8);
    }
    const textureKey = `moving_platform_${config.x}_${config.y}`;
    graphics.generateTexture(textureKey, config.width * 32, 16);
    graphics.destroy();

    this.sprite = scene.physics.add.image(config.x, config.y, textureKey);
    this.sprite.setImmovable(true);
    (this.sprite.body as Phaser.Physics.Arcade.Body).allowGravity = false;
  }

  /**
   * Update platform position each frame.
   */
  update(): void {
    if (this.axis === 'x') {
      this.sprite.x += this.speed * this.direction * 0.016;
      if (Math.abs(this.sprite.x - this.startX) >= this.range) {
        this.direction *= -1;
      }
    } else {
      this.sprite.y += this.speed * this.direction * 0.016;
      if (Math.abs(this.sprite.y - this.startY) >= this.range) {
        this.direction *= -1;
      }
    }
    // Update physics body to match position
    (this.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
  }
}

/**
 * Obstacle - Dangerous objects that interact with the player.
 * Can drain energy or block progress.
 */
export class Obstacle {
  public zone: Phaser.GameObjects.Zone;
  public graphics: Phaser.GameObjects.Graphics;
  public config: ObstacleConfig;

  constructor(scene: Phaser.Scene, config: ObstacleConfig) {
    this.config = config;

    // Visual representation
    this.graphics = scene.add.graphics();
    this.drawObstacle();

    // Physics zone for overlap detection
    this.zone = scene.add.zone(config.x, config.y, config.width, config.height);
    scene.physics.add.existing(this.zone, true);
  }

  private drawObstacle(): void {
    const { x, y, width, height, type } = this.config;

    this.graphics.clear();

    switch (type) {
      case 'spike':
        this.graphics.fillStyle(0xff3333, 0.8);
        // Draw triangle spikes
        const spikeCount = Math.floor(width / 16);
        for (let i = 0; i < spikeCount; i++) {
          const sx = x - width / 2 + i * 16;
          this.graphics.fillTriangle(sx, y + height / 2, sx + 8, y - height / 2, sx + 16, y + height / 2);
        }
        break;

      case 'energy_drain':
        this.graphics.fillStyle(0xff8800, 0.4);
        this.graphics.fillRect(x - width / 2, y - height / 2, width, height);
        this.graphics.lineStyle(1, 0xff8800, 0.8);
        this.graphics.strokeRect(x - width / 2, y - height / 2, width, height);
        break;

      case 'barrier':
      default:
        this.graphics.fillStyle(0x880000, 0.6);
        this.graphics.fillRect(x - width / 2, y - height / 2, width, height);
        this.graphics.lineStyle(2, 0xff0000, 0.8);
        this.graphics.strokeRect(x - width / 2, y - height / 2, width, height);
        // X pattern
        this.graphics.lineBetween(x - width / 2, y - height / 2, x + width / 2, y + height / 2);
        this.graphics.lineBetween(x + width / 2, y - height / 2, x - width / 2, y + height / 2);
        break;
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.zone.destroy();
  }
}

/**
 * Checkpoint - Saves player progress at specific locations.
 * Emits event when activated.
 */
export class Checkpoint {
  public sprite: Phaser.GameObjects.Graphics;
  public zone: Phaser.GameObjects.Zone;
  public id: string;
  public activated: boolean = false;

  private x: number;
  private y: number;
  private glowAlpha: number = 0.3;
  private glowDirection: number = 1;

  constructor(scene: Phaser.Scene, config: CheckpointConfig) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;

    // Visual
    this.sprite = scene.add.graphics();
    this.draw();

    // Activation zone
    this.zone = scene.add.zone(config.x, config.y, 32, 48);
    scene.physics.add.existing(this.zone, true);
  }

  /**
   * Activate this checkpoint.
   */
  activate(): void {
    if (this.activated) return;
    this.activated = true;
    this.draw();
  }

  /**
   * Update visual animation.
   */
  update(): void {
    if (!this.activated) return;

    // Pulsing glow effect
    this.glowAlpha += 0.02 * this.glowDirection;
    if (this.glowAlpha >= 0.8 || this.glowAlpha <= 0.3) {
      this.glowDirection *= -1;
    }
    this.draw();
  }

  private draw(): void {
    this.sprite.clear();

    if (this.activated) {
      // Activated: green glow
      this.sprite.fillStyle(0x00ff88, this.glowAlpha);
      this.sprite.fillCircle(this.x, this.y - 16, 12);
      this.sprite.fillStyle(0x00ff88, 1);
      this.sprite.fillRect(this.x - 2, this.y - 4, 4, 20);
    } else {
      // Inactive: dim gray
      this.sprite.fillStyle(0x444466, 0.6);
      this.sprite.fillCircle(this.x, this.y - 16, 10);
      this.sprite.fillStyle(0x444466, 1);
      this.sprite.fillRect(this.x - 2, this.y - 4, 4, 20);
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.zone.destroy();
  }
}

/**
 * TriggerZone - Invisible area that emits events when the player enters.
 * Useful for cinematics, level transitions, and narrative triggers.
 */
export class TriggerZone {
  public zone: Phaser.GameObjects.Zone;
  public id: string;
  public eventName: string;
  public triggered: boolean = false;

  private once: boolean;
  private data: Record<string, unknown>;
  private debugGraphics?: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, config: TriggerZoneConfig, debug: boolean = false) {
    this.id = config.id;
    this.eventName = config.eventName;
    this.once = config.once ?? true;
    this.data = config.data ?? {};

    this.zone = scene.add.zone(config.x, config.y, config.width, config.height);
    scene.physics.add.existing(this.zone, true);

    // Debug visualization
    if (debug) {
      this.debugGraphics = scene.add.graphics();
      this.debugGraphics.lineStyle(1, 0xffff00, 0.3);
      this.debugGraphics.strokeRect(
        config.x - config.width / 2,
        config.y - config.height / 2,
        config.width,
        config.height
      );
      this.debugGraphics.fillStyle(0xffff00, 0.05);
      this.debugGraphics.fillRect(
        config.x - config.width / 2,
        config.y - config.height / 2,
        config.width,
        config.height
      );
    }
  }

  /**
   * Check if trigger should fire. Returns event data if triggered.
   */
  tryTrigger(): { eventName: string; data: Record<string, unknown> } | null {
    if (this.once && this.triggered) return null;
    this.triggered = true;
    return { eventName: this.eventName, data: { ...this.data, triggerId: this.id } };
  }

  /**
   * Reset trigger for reuse (useful for non-once triggers).
   */
  reset(): void {
    this.triggered = false;
  }

  destroy(): void {
    this.zone.destroy();
    this.debugGraphics?.destroy();
  }
}

/**
 * InteractiveObject - Objects the player can interact with (terminals, items, NPCs).
 * Shows an interaction prompt when the player is nearby.
 */
export class InteractiveObject {
  public sprite: Phaser.GameObjects.Graphics;
  public zone: Phaser.GameObjects.Zone;
  public id: string;
  public type: string;
  public data: Record<string, unknown>;
  public isPlayerNear: boolean = false;

  private x: number;
  private y: number;
  private interactionRadius: number;
  private promptText: Phaser.GameObjects.Text;
  private pulseTimer: number = 0;

  constructor(scene: Phaser.Scene, config: InteractiveObjectConfig) {
    this.id = config.id;
    this.type = config.type;
    this.x = config.x;
    this.y = config.y;
    this.data = config.data ?? {};
    this.interactionRadius = config.interactionRadius ?? 48;

    // Visual representation based on type
    this.sprite = scene.add.graphics();
    this.draw();

    // Interaction zone
    this.zone = scene.add.zone(config.x, config.y, this.interactionRadius * 2, this.interactionRadius * 2);
    scene.physics.add.existing(this.zone, true);

    // Interaction prompt (hidden by default)
    this.promptText = scene.add.text(config.x, config.y - 40, '[E] Interact', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#00ff88',
      backgroundColor: '#000000aa',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5).setVisible(false).setDepth(50);
  }

  /**
   * Update visual state each frame.
   */
  update(playerX: number, playerY: number): void {
    const distance = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);
    this.isPlayerNear = distance <= this.interactionRadius;
    this.promptText.setVisible(this.isPlayerNear);

    // Pulse effect when player is near
    if (this.isPlayerNear) {
      this.pulseTimer += 0.05;
      this.draw(Math.sin(this.pulseTimer) * 0.3 + 0.7);
    } else {
      this.pulseTimer = 0;
      this.draw();
    }
  }

  /**
   * Called when player activates this object.
   * Returns the object data for external handling.
   */
  interact(): { id: string; type: string; data: Record<string, unknown> } {
    return { id: this.id, type: this.type, data: this.data };
  }

  private draw(alpha: number = 0.6): void {
    this.sprite.clear();

    switch (this.type) {
      case 'terminal':
        // Retro computer appearance
        this.sprite.fillStyle(0x333355, alpha);
        this.sprite.fillRect(this.x - 16, this.y - 20, 32, 28);
        this.sprite.fillStyle(0x001122, 1);
        this.sprite.fillRect(this.x - 12, this.y - 16, 24, 18);
        // Screen glow
        this.sprite.fillStyle(0x00ff88, alpha * 0.5);
        this.sprite.fillRect(this.x - 10, this.y - 14, 20, 14);
        // Base
        this.sprite.fillStyle(0x444466, 1);
        this.sprite.fillRect(this.x - 8, this.y + 8, 16, 4);
        this.sprite.fillRect(this.x - 12, this.y + 12, 24, 4);
        break;

      case 'item':
        // Glowing orb
        this.sprite.fillStyle(0xffaa00, alpha);
        this.sprite.fillCircle(this.x, this.y, 8);
        this.sprite.lineStyle(1, 0xffdd44, alpha);
        this.sprite.strokeCircle(this.x, this.y, 10);
        break;

      case 'npc':
        // Simple robot silhouette
        this.sprite.fillStyle(0x6666aa, alpha);
        this.sprite.fillRect(this.x - 12, this.y - 16, 24, 24);
        this.sprite.fillStyle(0x000000, 1);
        this.sprite.fillRect(this.x - 8, this.y - 12, 16, 12);
        this.sprite.fillStyle(0x88aaff, 1);
        this.sprite.fillRect(this.x - 4, this.y - 8, 3, 3);
        this.sprite.fillRect(this.x + 1, this.y - 8, 3, 3);
        break;

      case 'switch':
        // Toggle switch
        this.sprite.fillStyle(0x555577, alpha);
        this.sprite.fillRect(this.x - 8, this.y - 12, 16, 24);
        this.sprite.fillStyle(0x00ff88, alpha);
        this.sprite.fillCircle(this.x, this.y - 4, 5);
        break;

      default:
        this.sprite.fillStyle(0xaaaaaa, alpha);
        this.sprite.fillRect(this.x - 8, this.y - 8, 16, 16);
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.zone.destroy();
    this.promptText.destroy();
  }
}
