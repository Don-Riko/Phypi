import Phaser from 'phaser';

/**
 * TrajectoryRenderer - Draws mathematical trajectories in the game world.
 *
 * When a player submits a valid expression, this renders the resulting
 * path as a visible curve in the game world, showing where the function
 * would take the robot.
 */
export class TrajectoryRenderer {
  private graphics: Phaser.GameObjects.Graphics;
  private particles: Phaser.GameObjects.Graphics;
  private animationProgress: number = 0;
  private isAnimating: boolean = false;
  private currentPoints: Array<{ x: number; y: number }> = [];
  private originX: number = 0;
  private originY: number = 0;
  private scale: number = 20; // pixels per unit

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(5);
    this.particles = scene.add.graphics();
    this.particles.setDepth(6);
  }

  /**
   * Render a trajectory in the game world with animation.
   *
   * @param points Array of {x, y} mathematical coordinates
   * @param worldOriginX World X position of the terminal (origin)
   * @param worldOriginY World Y position of the terminal (origin)
   * @param scale Pixels per mathematical unit
   */
  showTrajectory(
    points: Array<{ x: number; y: number }>,
    worldOriginX: number,
    worldOriginY: number,
    scale: number = 20
  ): void {
    this.currentPoints = points;
    this.originX = worldOriginX;
    this.originY = worldOriginY;
    this.scale = scale;
    this.animationProgress = 0;
    this.isAnimating = true;
  }

  /**
   * Clear the rendered trajectory.
   */
  clear(): void {
    this.graphics.clear();
    this.particles.clear();
    this.isAnimating = false;
    this.currentPoints = [];
  }

  /**
   * Update animation (call from scene update).
   */
  update(): void {
    if (!this.isAnimating || this.currentPoints.length === 0) return;

    this.animationProgress += 0.02;
    if (this.animationProgress >= 1) {
      this.animationProgress = 1;
      this.isAnimating = false;
    }

    this.draw();
  }

  /**
   * Get world position for a trajectory point index.
   * Useful for moving objects along the path.
   */
  getWorldPoint(index: number): { x: number; y: number } | null {
    if (index < 0 || index >= this.currentPoints.length) return null;
    const p = this.currentPoints[index];
    return {
      x: this.originX + p.x * this.scale,
      y: this.originY - p.y * this.scale, // Y is inverted in screen coords
    };
  }

  private draw(): void {
    this.graphics.clear();
    this.particles.clear();

    const visibleCount = Math.floor(this.currentPoints.length * this.animationProgress);
    if (visibleCount < 2) return;

    // Draw trajectory path
    this.graphics.lineStyle(2, 0x00ff88, 0.7);
    this.graphics.beginPath();

    for (let i = 0; i < visibleCount; i++) {
      const p = this.currentPoints[i];
      const wx = this.originX + p.x * this.scale;
      const wy = this.originY - p.y * this.scale;

      if (i === 0) {
        this.graphics.moveTo(wx, wy);
      } else {
        this.graphics.lineTo(wx, wy);
      }
    }
    this.graphics.strokePath();

    // Draw dots at key points
    this.graphics.fillStyle(0x00ff88, 0.9);
    for (let i = 0; i < visibleCount; i += Math.max(1, Math.floor(visibleCount / 10))) {
      const p = this.currentPoints[i];
      const wx = this.originX + p.x * this.scale;
      const wy = this.originY - p.y * this.scale;
      this.graphics.fillCircle(wx, wy, 3);
    }

    // Animated head particle at current position
    if (this.isAnimating && visibleCount > 0) {
      const lastPoint = this.currentPoints[visibleCount - 1];
      const wx = this.originX + lastPoint.x * this.scale;
      const wy = this.originY - lastPoint.y * this.scale;

      this.particles.fillStyle(0x00ffaa, 1);
      this.particles.fillCircle(wx, wy, 5);
      this.particles.fillStyle(0x00ffaa, 0.3);
      this.particles.fillCircle(wx, wy, 10);
    }

    // Origin marker
    this.graphics.fillStyle(0xffaa00, 0.8);
    this.graphics.fillCircle(this.originX, this.originY, 4);
  }

  destroy(): void {
    this.graphics.destroy();
    this.particles.destroy();
  }
}
