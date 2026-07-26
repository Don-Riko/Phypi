import Phaser from 'phaser';

/**
 * Transport mode for the drone.
 */
export type DroneMode = 'hook' | 'platform';

/**
 * Drone - Allied transport entity.
 *
 * Simplified approach: uses Phaser tweens for reliable movement.
 * The drone appears near the player, picks them up, and flies
 * directly to the destination checkpoint using a tween path.
 *
 * Appearance: 2:1 ratio body, green blinking eyes, turbine fire.
 */
export class Drone {
  public sprite: Phaser.GameObjects.Container;
  public isActive: boolean = false;
  public mode: DroneMode = 'hook';

  private scene: Phaser.Scene;
  private bodyGraphics!: Phaser.GameObjects.Graphics;
  private fireGraphics!: Phaser.GameObjects.Graphics;
  private hookGraphics!: Phaser.GameObjects.Graphics;
  private sensorGraphics!: Phaser.GameObjects.Graphics;
  private eyeBlink: boolean = false;
  private blinkTimer: number = 0;
  private fireFrame: number = 0;

  // Transport state
  private isMoving: boolean = false;
  private isArriving: boolean = false; // Fly-in not yet complete
  private carriedPlayer: Phaser.Physics.Arcade.Sprite | null = null;
  private onArrival?: () => void;
  private destinationX: number = 0;
  private destinationY: number = 0;

  // Dimensions
  private readonly WIDTH = 48;
  private readonly HEIGHT = 24;
  private readonly MIN_CLEARANCE = 36;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.sprite = scene.add.container(0, 0);
    this.sprite.setDepth(15);
    this.sprite.setVisible(false);

    this.bodyGraphics = scene.add.graphics();
    this.sprite.add(this.bodyGraphics);

    this.fireGraphics = scene.add.graphics();
    this.sprite.add(this.fireGraphics);

    this.hookGraphics = scene.add.graphics();
    this.hookGraphics.setDepth(14);

    this.sensorGraphics = scene.add.graphics();
    this.sensorGraphics.setDepth(13);

    this.drawBody();
  }

  /**
   * Activate drone: appears above player, waits for boarding.
   */
  activate(
    playerX: number,
    playerY: number,
    mode: DroneMode,
    destX: number,
    destY: number,
    onArrival?: () => void
  ): void {
    this.mode = mode;
    this.destinationX = destX;
    this.destinationY = destY - 40; // Land slightly above platform
    this.onArrival = onArrival;
    this.isActive = true;
    this.isMoving = false;
    this.isArriving = true; // Not ready until fly-in completes
    this.carriedPlayer = null;

    // Drone appears above the player
    const spawnX = playerX + 60;
    const spawnY = playerY - 120;
    this.sprite.setPosition(spawnX, spawnY - 80);
    this.sprite.setAlpha(1);
    this.sprite.setVisible(true);

    // Fly in animation
    this.scene.tweens.add({
      targets: this.sprite,
      x: playerX + 30,
      y: playerY - 60,
      duration: 1200,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.isArriving = false; // Now ready to board
      },
    });
  }

  /**
   * Start transport: pick up player and fly to destination.
   */
  startTransport(player: Phaser.Physics.Arcade.Sprite): void {
    if (this.isMoving) return;
    this.carriedPlayer = player;
    this.isMoving = true;

    // Disable player physics
    const body = player.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = false;
    player.setVelocity(0, 0);

    // Tween the drone to the destination — guaranteed arrival
    this.scene.tweens.add({
      targets: this.sprite,
      x: this.destinationX,
      y: this.destinationY - this.MIN_CLEARANCE,
      duration: 3000,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        // Keep player attached during flight
        if (this.carriedPlayer) {
          if (this.mode === 'hook') {
            this.carriedPlayer.setPosition(this.sprite.x, this.sprite.y + 50);
          } else {
            this.carriedPlayer.setPosition(this.sprite.x, this.sprite.y - 20);
          }
          this.carriedPlayer.setVelocity(0, 0);
        }
      },
      onComplete: () => {
        this.arrivedAtTarget();
      },
    });
  }

  /**
   * Check if drone is ready to board (visible and waiting).
   */
  isReadyToBoard(): boolean {
    return this.isActive && !this.isMoving && !this.isArriving && this.carriedPlayer === null;
  }

  /**
   * Check if the drone is actively carrying the player.
   */
  isCarrying(): boolean {
    return this.carriedPlayer !== null;
  }

  /**
   * Update per frame (animation only).
   */
  update(): void {
    if (!this.isActive) return;
    this.updateAnimation();
    this.updateHookVisual();
    this.updateSensor();
  }

  deactivate(): void {
    this.isActive = false;
    this.isMoving = false;
    this.sprite.setVisible(false);
    this.hookGraphics.clear();
    this.sensorGraphics.clear();
    this.carriedPlayer = null;
  }

  private arrivedAtTarget(): void {
    this.isMoving = false;

    if (this.carriedPlayer) {
      // Release player onto the platform
      const body = this.carriedPlayer.body as Phaser.Physics.Arcade.Body;
      body.allowGravity = true;
      // Place player at destination ground level
      this.carriedPlayer.setPosition(this.destinationX, this.destinationY);
      this.carriedPlayer.setVelocity(0, 0);
      this.carriedPlayer = null;
    }

    if (this.onArrival) this.onArrival();

    // Drone flies away
    this.scene.time.delayedCall(500, () => {
      this.scene.tweens.add({
        targets: this.sprite,
        y: this.sprite.y - 200,
        alpha: 0,
        duration: 1000,
        ease: 'Sine.easeIn',
        onComplete: () => this.deactivate(),
      });
    });
  }

  private updateAnimation(): void {
    this.blinkTimer += 16;
    if (this.blinkTimer > 2000) {
      this.eyeBlink = !this.eyeBlink;
      if (this.eyeBlink) {
        this.scene.time.delayedCall(150, () => { this.eyeBlink = false; });
      }
      this.blinkTimer = 0;
    }
    this.fireFrame = (this.fireFrame + 1) % 4;
    this.drawBody();
    this.drawFire();
  }

  private updateHookVisual(): void {
    this.hookGraphics.clear();
    if (!this.carriedPlayer || this.mode !== 'hook') return;

    this.hookGraphics.lineStyle(2, 0x888899, 0.8);
    this.hookGraphics.lineBetween(
      this.sprite.x, this.sprite.y + this.HEIGHT / 2,
      this.carriedPlayer.x, this.carriedPlayer.y - 16
    );
    this.hookGraphics.fillStyle(0xaaaacc, 1);
    this.hookGraphics.fillCircle(this.carriedPlayer.x, this.carriedPlayer.y - 16, 3);
  }

  private updateSensor(): void {
    this.sensorGraphics.clear();
    if (!this.isActive) return;

    const x = this.sprite.x;
    const y = this.sprite.y;

    this.sensorGraphics.lineStyle(1, 0x00ff66, 0.2);
    this.sensorGraphics.lineBetween(x - 10, y + this.HEIGHT / 2, x - 16, y + this.MIN_CLEARANCE);
    this.sensorGraphics.lineBetween(x + 10, y + this.HEIGHT / 2, x + 16, y + this.MIN_CLEARANCE);
    this.sensorGraphics.lineStyle(1, 0x00ff66, 0.12);
    this.sensorGraphics.lineBetween(x - 18, y + this.MIN_CLEARANCE, x + 18, y + this.MIN_CLEARANCE);

    const pulse = (Math.sin(Date.now() * 0.005) + 1) * 0.2;
    this.sensorGraphics.fillStyle(0x00ff66, 0.15 + pulse);
    this.sensorGraphics.fillCircle(x, y + this.MIN_CLEARANCE, 3);
  }

  private drawBody(): void {
    const g = this.bodyGraphics;
    g.clear();
    const w = this.WIDTH;
    const h = this.HEIGHT;

    g.fillStyle(0x3a3a5a, 1);
    g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle(0x5a5a7a, 1);
    g.fillRect(-w / 2, -h / 2, w, 3);
    g.fillStyle(0x2a2a4a, 1);
    g.fillRect(-w / 2, -h / 2, 4, h);
    g.fillRect(w / 2 - 4, -h / 2, 4, h);

    // Face
    g.fillStyle(0x000000, 1);
    g.fillRect(-12, -h / 2 + 4, 24, h - 8);

    // Eyes (green, blinking)
    if (!this.eyeBlink) {
      g.fillStyle(0x00ff66, 1);
      g.fillRect(-8, -3, 5, 5);
      g.fillRect(3, -3, 5, 5);
    } else {
      g.fillStyle(0x00ff66, 0.5);
      g.fillRect(-8, -1, 5, 2);
      g.fillRect(3, -1, 5, 2);
    }

    // Turbine housings
    g.fillStyle(0x444466, 1);
    g.fillRect(-w / 2 - 4, 2, 8, 8);
    g.fillRect(w / 2 - 4, 2, 8, 8);
  }

  private drawFire(): void {
    const g = this.fireGraphics;
    g.clear();
    const w = this.WIDTH;

    const fireColors = [0xff6600, 0xff8800, 0xffaa00, 0xffcc00];
    const color = fireColors[this.fireFrame];
    const fireH = 4 + (this.fireFrame % 2) * 3;

    g.fillStyle(color, 0.8);
    g.fillRect(-w / 2 - 2, this.HEIGHT / 2, 4, fireH);
    g.fillRect(w / 2 - 2, this.HEIGHT / 2, 4, fireH);

    g.fillStyle(0xff4400, 0.5);
    g.fillRect(-w / 2 - 1, this.HEIGHT / 2 + fireH, 2, 3);
    g.fillRect(w / 2 - 1, this.HEIGHT / 2 + fireH, 2, 3);

    if (this.isMoving) {
      g.fillStyle(0x00ff66, 0.2);
      g.fillRect(-6, this.HEIGHT / 2, 12, 2 + this.fireFrame);
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.hookGraphics.destroy();
    this.sensorGraphics.destroy();
  }
}
