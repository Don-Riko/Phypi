import Phaser from 'phaser';

/**
 * GameScene - Main gameplay scene.
 * Handles the core game loop: input, physics, camera, and world rendering.
 */
export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };

  // World dimensions
  private readonly WORLD_WIDTH = 2400;
  private readonly WORLD_HEIGHT = 800;

  // Player movement configuration
  private readonly PLAYER_SPEED = 200;
  private readonly PLAYER_JUMP = -400;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.createWorld();
    this.createPlayer();
    this.createPlatforms();
    this.setupCamera();
    this.setupInput();
    this.setupCollisions();
    this.createHUD();
  }

  update(): void {
    this.handlePlayerInput();
  }

  /**
   * Creates the game world background.
   */
  private createWorld(): void {
    // Set world bounds
    this.physics.world.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);

    // Background color gradient effect using tiles
    for (let x = 0; x < this.WORLD_WIDTH; x += 32) {
      for (let y = 0; y < this.WORLD_HEIGHT; y += 32) {
        this.add.image(x, y, 'background').setOrigin(0).setAlpha(0.3);
      }
    }

    // Decorative grid lines for depth
    const gridGraphics = this.add.graphics();
    gridGraphics.lineStyle(1, 0x2a2a4e, 0.2);
    for (let x = 0; x < this.WORLD_WIDTH; x += 64) {
      gridGraphics.lineBetween(x, 0, x, this.WORLD_HEIGHT);
    }
    for (let y = 0; y < this.WORLD_HEIGHT; y += 64) {
      gridGraphics.lineBetween(0, y, this.WORLD_WIDTH, y);
    }
  }

  /**
   * Creates the player sprite with physics.
   */
  private createPlayer(): void {
    this.player = this.physics.add.sprite(100, 600, 'player');
    this.player.setBounce(0.1);
    this.player.setCollideWorldBounds(true);
    this.player.setDragX(600);
  }

  /**
   * Creates the platform layout for the test level.
   * Uses a data-driven approach for easy modification.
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
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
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
  }

  /**
   * Sets up physics collisions between entities.
   */
  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.platforms);
  }

  /**
   * Processes player input each frame.
   */
  private handlePlayerInput(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    // Horizontal movement
    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      this.player.setVelocityX(-this.PLAYER_SPEED);
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      this.player.setVelocityX(this.PLAYER_SPEED);
    }

    // Jump (only when on ground)
    if ((this.cursors.up.isDown || this.wasd.W.isDown || this.cursors.space.isDown) && onGround) {
      this.player.setVelocityY(this.PLAYER_JUMP);
    }
  }

  /**
   * Creates a simple HUD overlay (fixed to camera).
   */
  private createHUD(): void {
    const hudText = this.add.text(16, 16, 'PHY-P1 // Phase 1', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#00ff88',
    });
    hudText.setScrollFactor(0);
    hudText.setDepth(100);

    const controlsText = this.add.text(16, 36, 'WASD / Arrows: Move | Space/Up: Jump', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#8888aa',
    });
    controlsText.setScrollFactor(0);
    controlsText.setDepth(100);
  }
}
