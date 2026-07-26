import Phaser from 'phaser';
import { Player, EmotionalState } from '../entities/Player';

/**
 * GameScene - Main gameplay scene.
 * Handles the core game loop: input, physics, camera, and world rendering.
 */
export class GameScene extends Phaser.Scene {
  private player!: Player;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };

  // HUD elements
  private energyBar!: Phaser.GameObjects.Graphics;
  private stateText!: Phaser.GameObjects.Text;

  // World dimensions
  private readonly WORLD_WIDTH = 2400;
  private readonly WORLD_HEIGHT = 800;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.createWorld();
    this.createPlatforms();
    this.createPlayer();
    this.setupCamera();
    this.setupInput();
    this.setupCollisions();
    this.createHUD();
  }

  update(): void {
    this.handlePlayerInput();
    this.player.update();
    this.updateHUD();
  }

  /**
   * Creates the game world background.
   */
  private createWorld(): void {
    this.physics.world.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);

    // Background grid for depth perception
    const gridGraphics = this.add.graphics();
    gridGraphics.lineStyle(1, 0x2a2a4e, 0.15);
    for (let x = 0; x < this.WORLD_WIDTH; x += 64) {
      gridGraphics.lineBetween(x, 0, x, this.WORLD_HEIGHT);
    }
    for (let y = 0; y < this.WORLD_HEIGHT; y += 64) {
      gridGraphics.lineBetween(0, y, this.WORLD_WIDTH, y);
    }
  }

  /**
   * Creates the player entity using the Player class.
   */
  private createPlayer(): void {
    this.player = new Player(this, 100, 600);
  }

  /**
   * Creates the platform layout.
   * Data-driven approach for easy modification.
   */
  private createPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();

    // Platform data: [x, y, width (in tiles)]
    const platformData: Array<[number, number, number]> = [
      // Ground floor
      [0, 768, 75],
      // Floating platforms
      [300, 620, 4],
      [550, 520, 3],
      [800, 450, 5],
      [1100, 550, 3],
      [1350, 420, 4],
      [1600, 520, 3],
      [1850, 380, 5],
      [2100, 480, 4],
      [2300, 350, 3],
    ];

    for (const [x, y, tileCount] of platformData) {
      for (let i = 0; i < tileCount; i++) {
        const tile = this.platforms.create(x + i * 32, y, 'platform') as Phaser.Physics.Arcade.Sprite;
        tile.refreshBody();
      }
    }
  }

  /**
   * Configures the camera to follow the player smoothly.
   */
  private setupCamera(): void {
    this.cameras.main.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(50, 50);
  }

  /**
   * Sets up keyboard input controls.
   */
  private setupInput(): void {
    if (!this.input.keyboard) return;

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // Debug emotion keys (1-6 for testing emotional states)
    this.input.keyboard.on('keydown-ONE', () => this.player.setEmotion(EmotionalState.Normal));
    this.input.keyboard.on('keydown-TWO', () => this.player.setEmotion(EmotionalState.Alert, 2000));
    this.input.keyboard.on('keydown-THREE', () => this.player.setEmotion(EmotionalState.Danger, 2000));
    this.input.keyboard.on('keydown-FOUR', () => this.player.setEmotion(EmotionalState.Confused, 2000));
    this.input.keyboard.on('keydown-FIVE', () => this.player.setEmotion(EmotionalState.Success, 2000));
    this.input.keyboard.on('keydown-SIX', () => this.player.setEmotion(EmotionalState.Processing, 2000));
  }

  /**
   * Sets up physics collisions between entities.
   */
  private setupCollisions(): void {
    this.physics.add.collider(this.player.sprite, this.platforms);
  }

  /**
   * Processes player input each frame.
   */
  private handlePlayerInput(): void {
    // Horizontal movement
    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      this.player.moveLeft();
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      this.player.moveRight();
    }

    // Jump
    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
        Phaser.Input.Keyboard.JustDown(this.wasd.W) ||
        Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
      this.player.jump();
    }
  }

  /**
   * Creates the HUD overlay (fixed to camera).
   */
  private createHUD(): void {
    // Title
    this.add.text(16, 16, 'PHY-P1 // Demo v1.0', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#00ff88',
    }).setScrollFactor(0).setDepth(100);

    // Controls hint
    this.add.text(16, 34, 'WASD/Arrows: Move | Space: Jump | 1-6: Emotions', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#666688',
    }).setScrollFactor(0).setDepth(100);

    // Energy bar background
    this.energyBar = this.add.graphics();
    this.energyBar.setScrollFactor(0);
    this.energyBar.setDepth(100);

    // State indicator text
    this.stateText = this.add.text(16, 70, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#aaaacc',
    }).setScrollFactor(0).setDepth(100);
  }

  /**
   * Updates the HUD display each frame.
   */
  private updateHUD(): void {
    // Energy bar
    this.energyBar.clear();
    const barX = 16;
    const barY = 52;
    const barWidth = 120;
    const barHeight = 10;

    // Background
    this.energyBar.fillStyle(0x222233, 0.8);
    this.energyBar.fillRect(barX, barY, barWidth, barHeight);

    // Energy fill
    const energyPercent = this.player.getEnergyPercent();
    const energyColor = energyPercent > 0.5 ? 0x00ff88 : energyPercent > 0.25 ? 0xffaa00 : 0xff3333;
    this.energyBar.fillStyle(energyColor, 1);
    this.energyBar.fillRect(barX + 1, barY + 1, (barWidth - 2) * energyPercent, barHeight - 2);

    // Border
    this.energyBar.lineStyle(1, 0x4a4a6a, 1);
    this.energyBar.strokeRect(barX, barY, barWidth, barHeight);

    // State text
    this.stateText.setText(
      `State: ${this.player.movementState} | Emotion: ${this.player.emotionalState} | Energy: ${Math.round(this.player.energy)}`
    );
  }
}
