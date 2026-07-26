import Phaser from 'phaser';

/**
 * Transport mode for the drone.
 * - hook: carries player underneath (for arcs/curves)
 * - platform: player stands on top (for straight lines)
 */
export type DroneMode = 'hook' | 'platform';

/**
 * Drone - Allied transport entity that follows solved trajectories.
 *
 * Appearance: 2:1 ratio (wider than tall), same face as Phy-P1 but
 * with blinking green eyes. Has turbine fire animation below.
 *
 * Behavior:
 * - Spawns at trajectory start after terminal is solved
 * - Follows the trajectory path point by point
 * - hook mode: carries player via cable to target ground
 * - platform mode: player rides on top, jumps off at target
 */
export class Drone {
  public sprite: Phaser.GameObjects.Container;
  public body: Phaser.GameObjects.Graphics;
  public isActive: boolean = false;
  public mode: DroneMode = 'hook';

  private scene: Phaser.Scene;
  private bodyGraphics!: Phaser.GameObjects.Graphics;
  private fireGraphics!: Phaser.GameObjects.Graphics;
  private hookGraphics!: Phaser.GameObjects.Graphics;
  private eyeBlink: boolean = false;
  private blinkTimer: number = 0;
  private fireFrame: number = 0;

  // Path following
  private path: Array<{ x: number; y: number }> = [];
  private pathIndex: number = 0;
  private speed: number = 4; // pixels per frame
  private isMoving: boolean = false;
  private onArrival?: () => void;

  // Player reference for transport
  private carriedPlayer: Phaser.Physics.Arcade.Sprite | null = null;

  // Dimensions (2:1 ratio)
  private readonly WIDTH = 48;
  private readonly HEIGHT = 24;
  private readonly MIN_CLEARANCE = 36; // Min height above path (player height + margin)

  // Proximity sensor visual
  private sensorGraphics!: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;

    // Container holds all drone visuals
    this.sprite = scene.add.container(x, y);
    this.sprite.setDepth(15);
    this.sprite.setVisible(false);

    // Main body
    this.bodyGraphics = scene.add.graphics();
    this.sprite.add(this.bodyGraphics);

    // Turbine fire
    this.fireGraphics = scene.add.graphics();
    this.sprite.add(this.fireGraphics);

    // Hook/cable line
    this.hookGraphics = scene.add.graphics();
    this.hookGraphics.setDepth(14);

    // Proximity sensor visual
    this.sensorGraphics = scene.add.graphics();
    this.sensorGraphics.setDepth(13);

    // Placeholder body reference for physics (not used directly)
    this.body = this.bodyGraphics;

    this.drawBody();
  }

  /**
   * Activate the drone at a position with a trajectory to follow.
   * @param startX World X start
   * @param startY World Y start
   * @param trajectory Array of world-space points (shape guide)
   * @param mode 'hook' (carry below) or 'platform' (ride on top)
   * @param destinationX Final destination X (next checkpoint)
   * @param destinationY Final destination Y (next checkpoint ground)
   * @param onArrival Callback when drone reaches the end
   */
  activate(
    startX: number,
    startY: number,
    trajectory: Array<{ x: number; y: number }>,
    mode: DroneMode,
    destinationX: number,
    destinationY: number,
    onArrival?: () => void
  ): void {
    this.mode = mode;
    this.pathIndex = 0;
    this.isActive = true;
    this.isMoving = false;
    this.onArrival = onArrival;

    // Build path: follow trajectory shape, but END at the real checkpoint destination
    // Clamp all points so drone never exceeds destination height (no overshooting)
    const minY = Math.min(startY, destinationY) - 50; // Allow 50px above destination max
    const sampled = this.samplePath(trajectory, 15).map(p => ({
      x: p.x,
      y: Math.max(minY, p.y), // Clamp: don't go higher than destination - 50
    }));

    // Trim points that go backwards or overshoot past destination X
    const clampedPath: Array<{ x: number; y: number }> = [];
    for (const p of sampled) {
      clampedPath.push(p);
      // If we've passed the destination X, stop adding intermediate points
      if (Math.abs(p.x - destinationX) < 30 && Math.abs(p.y - destinationY) < 60) {
        break;
      }
    }

    // Final point is always the exact destination
    clampedPath.push({ x: destinationX, y: destinationY });

    this.path = clampedPath;

    // Position at start
    this.sprite.setPosition(startX, startY - 30);
    this.sprite.setVisible(true);

    // Entry animation: fly in from above
    this.scene.tweens.add({
      targets: this.sprite,
      y: startY - (mode === 'hook' ? 40 : 20),
      duration: 800,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.isMoving = false; // Wait for player to board
      },
    });
  }

  /**
   * Start moving along the path (called when player boards).
   */
  startTransport(player: Phaser.Physics.Arcade.Sprite): void {
    this.carriedPlayer = player;
    this.isMoving = true;
    this.pathIndex = 0;

    // Disable player gravity while being carried
    (player.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    player.setVelocity(0, 0);
  }

  /**
   * Update drone each frame.
   */
  update(): void {
    if (!this.isActive) return;

    this.updateAnimation();

    if (!this.isMoving) {
      this.updateHookVisual();
      return;
    }

    // Follow path — drone maintains MIN_CLEARANCE above the trajectory
    // Clamp within world bounds (never go above Y=20 or below world height)
    if (this.pathIndex < this.path.length) {
      const target = this.path[this.pathIndex];
      const targetX = target.x;
      // Clamp Y: drone never goes above Y=20 (viewport top margin)
      const targetY = Math.max(20, target.y - this.MIN_CLEARANCE);

      const dx = targetX - this.sprite.x;
      const dy = targetY - this.sprite.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < this.speed * 3) {
        this.pathIndex++;
      } else {
        const moveSpeed = Math.min(this.speed, dist * 0.08);
        this.sprite.x += (dx / dist) * moveSpeed;
        this.sprite.y += (dy / dist) * moveSpeed;
      }

      // Clamp drone position within level bounds
      this.sprite.y = Math.max(20, this.sprite.y);

      this.updateCarriedPlayer();
    } else {
      this.arrivedAtTarget();
    }

    this.updateHookVisual();
    this.updateSensor();
  }

  /**
   * Check if drone is ready for player to board.
   */
  isReadyToBoard(): boolean {
    return this.isActive && !this.isMoving && this.pathIndex === 0;
  }

  /**
   * Deactivate and hide the drone.
   */
  deactivate(): void {
    this.isActive = false;
    this.isMoving = false;
    this.sprite.setVisible(false);
    this.hookGraphics.clear();
    this.sensorGraphics.clear();
    this.carriedPlayer = null;
  }

  // ═══════════════════════════════════════════
  // PRIVATE
  // ═══════════════════════════════════════════

  /**
   * Sample a path to a maximum number of evenly-spaced waypoints.
   * This ensures smooth movement regardless of how many points the math generates.
   */
  private samplePath(
    original: Array<{ x: number; y: number }>,
    maxPoints: number
  ): Array<{ x: number; y: number }> {
    if (original.length <= maxPoints) return [...original];

    const step = (original.length - 1) / (maxPoints - 1);
    const sampled: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < maxPoints; i++) {
      const idx = Math.min(Math.floor(i * step), original.length - 1);
      sampled.push(original[idx]);
    }

    return sampled;
  }

  private updateCarriedPlayer(): void {
    if (!this.carriedPlayer) return;

    if (this.mode === 'hook') {
      // Player hangs below drone via hook
      this.carriedPlayer.setPosition(this.sprite.x, this.sprite.y + 50);
      this.carriedPlayer.setVelocity(0, 0);
    } else {
      // Player rides on top of drone
      this.carriedPlayer.setPosition(this.sprite.x, this.sprite.y - 20);
      this.carriedPlayer.setVelocity(0, 0);
    }
  }

  private arrivedAtTarget(): void {
    this.isMoving = false;

    if (this.carriedPlayer) {
      // Release player
      (this.carriedPlayer.body as Phaser.Physics.Arcade.Body).allowGravity = true;

      if (this.mode === 'platform') {
        // Give a small upward velocity so player can jump off
        this.carriedPlayer.setVelocityY(-100);
      } else {
        // Drop gently
        this.carriedPlayer.setVelocityY(50);
      }

      this.carriedPlayer = null;
    }

    // Callback
    if (this.onArrival) {
      this.onArrival();
    }

    // Drone flies away after short delay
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
    // Eye blink (every ~2s)
    this.blinkTimer += 16;
    if (this.blinkTimer > 2000) {
      this.eyeBlink = !this.eyeBlink;
      if (this.eyeBlink) {
        this.scene.time.delayedCall(150, () => { this.eyeBlink = false; });
      }
      this.blinkTimer = 0;
    }

    // Fire animation
    this.fireFrame = (this.fireFrame + 1) % 4;

    this.drawBody();
    this.drawFire();
  }

  private updateHookVisual(): void {
    this.hookGraphics.clear();
    if (!this.carriedPlayer || this.mode !== 'hook') return;

    // Draw cable from drone to player
    this.hookGraphics.lineStyle(2, 0x888899, 0.8);
    this.hookGraphics.lineBetween(
      this.sprite.x, this.sprite.y + this.HEIGHT / 2,
      this.carriedPlayer.x, this.carriedPlayer.y - 16
    );

    // Hook point
    this.hookGraphics.fillStyle(0xaaaacc, 1);
    this.hookGraphics.fillCircle(this.carriedPlayer.x, this.carriedPlayer.y - 16, 3);
  }

  /**
   * Draw proximity sensor field below the drone.
   * Shows clearance zone to reinforce the "safe height" concept.
   */
  private updateSensor(): void {
    this.sensorGraphics.clear();
    if (!this.isActive) return;

    const x = this.sprite.x;
    const y = this.sprite.y;

    // Sensor cone/field below drone
    this.sensorGraphics.lineStyle(1, 0x00ff66, 0.25);

    // Two angled lines forming a detection cone
    this.sensorGraphics.lineBetween(x - 12, y + this.HEIGHT / 2, x - 20, y + this.MIN_CLEARANCE + 10);
    this.sensorGraphics.lineBetween(x + 12, y + this.HEIGHT / 2, x + 20, y + this.MIN_CLEARANCE + 10);

    // Horizontal scan line at clearance distance
    this.sensorGraphics.lineStyle(1, 0x00ff66, 0.15);
    this.sensorGraphics.lineBetween(x - 22, y + this.MIN_CLEARANCE, x + 22, y + this.MIN_CLEARANCE);

    // Pulsing dot at center bottom
    const pulse = (Math.sin(Date.now() * 0.005) + 1) * 0.3;
    this.sensorGraphics.fillStyle(0x00ff66, 0.2 + pulse);
    this.sensorGraphics.fillCircle(x, y + this.MIN_CLEARANCE, 3);
  }

  private drawBody(): void {
    const g = this.bodyGraphics;
    g.clear();
    const w = this.WIDTH;
    const h = this.HEIGHT;

    // Main body (2:1 ratio, dark metal)
    g.fillStyle(0x3a3a5a, 1);
    g.fillRect(-w / 2, -h / 2, w, h);

    // Top highlight
    g.fillStyle(0x5a5a7a, 1);
    g.fillRect(-w / 2, -h / 2, w, 3);

    // Side panels
    g.fillStyle(0x2a2a4a, 1);
    g.fillRect(-w / 2, -h / 2, 4, h);
    g.fillRect(w / 2 - 4, -h / 2, 4, h);

    // Screen/face area (center)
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

    // Turbine housings (left and right)
    g.fillStyle(0x444466, 1);
    g.fillRect(-w / 2 - 4, 2, 8, 8);
    g.fillRect(w / 2 - 4, 2, 8, 8);
  }

  private drawFire(): void {
    const g = this.fireGraphics;
    g.clear();
    const w = this.WIDTH;

    // Turbine fire (animated)
    const fireColors = [0xff6600, 0xff8800, 0xffaa00, 0xffcc00];
    const color = fireColors[this.fireFrame];
    const fireH = 4 + (this.fireFrame % 2) * 3;

    // Left turbine fire
    g.fillStyle(color, 0.8);
    g.fillRect(-w / 2 - 2, this.HEIGHT / 2, 4, fireH);
    g.fillStyle(0xff4400, 0.5);
    g.fillRect(-w / 2 - 1, this.HEIGHT / 2 + fireH, 2, 3);

    // Right turbine fire
    g.fillStyle(color, 0.8);
    g.fillRect(w / 2 - 2, this.HEIGHT / 2, 4, fireH);
    g.fillStyle(0xff4400, 0.5);
    g.fillRect(w / 2 - 1, this.HEIGHT / 2 + fireH, 2, 3);

    // Center glow (subtle)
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
