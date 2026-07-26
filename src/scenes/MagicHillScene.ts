import Phaser from 'phaser';
import { Player, EmotionalState } from '../entities/Player';
import { Drone, DroneMode } from '../entities/Drone';
import { LevelLoader, LoadedLevel } from '../systems/LevelLoader';
import { MAGIC_HILL_LEVEL } from '../data/levels/magic-hill';
import { TerminalUI } from '../ui/TerminalUI';
import { TrajectoryRenderer } from '../ui/TrajectoryRenderer';
import { PauseMenu } from '../ui/PauseMenu';
import { DialogueBox, DialogueMessage } from '../ui/DialogueBox';
import { ChallengeContext } from '../math-engine';
import { EventBus, GameEvents } from '../systems/EventBus';
import { SaveManager, CheckpointSaveState } from '../systems/SaveManager';

/**
 * MagicHillScene - First complete level: "The Wizard Hill"
 *
 * Educational theme: Functions and graphs.
 * The player solves 3 trajectory challenges to reach the magic hat.
 * Includes narrative triggers, checkpoints, and a completion cinematic.
 */
export class MagicHillScene extends Phaser.Scene {
  private player!: Player;
  private level!: LoadedLevel;
  private levelLoader!: LevelLoader;
  private terminalUI!: TerminalUI;
  private trajectoryRenderer!: TrajectoryRenderer;
  private pauseMenu!: PauseMenu;
  private dialogueBox!: DialogueBox;

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private interactKey!: Phaser.Input.Keyboard.Key;

  // Level state
  private challengesSolved: number = 0;
  private hatCollected: boolean = false;
  private cinematicActive: boolean = false;
  private lastActivatedCheckpoint: string | null = null;
  private drone!: Drone;
  private solvedTrajectories: Phaser.GameObjects.Graphics[] = [];

  // HUD
  private energyBar!: Phaser.GameObjects.Graphics;
  private stateText!: Phaser.GameObjects.Text;
  private challengeCounter!: Phaser.GameObjects.Text;
  private notificationText!: Phaser.GameObjects.Text;
  private notificationTimer?: Phaser.Time.TimerEvent;

  // Background decoration
  private starfield!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'MagicHillScene' });
  }

  private continueState: CheckpointSaveState | null = null;

  init(data?: { continueFromCheckpoint?: boolean }): void {
    // If continuing from checkpoint, load saved state
    if (data?.continueFromCheckpoint) {
      this.continueState = SaveManager.getCheckpointState();
    } else {
      this.continueState = null;
    }
  }

  create(): void {
    this.levelLoader = new LevelLoader(this);
    this.terminalUI = new TerminalUI(this);
    this.trajectoryRenderer = new TrajectoryRenderer(this);
    this.pauseMenu = new PauseMenu(this);
    this.pauseMenu.setBlockCheck(() => this.terminalUI.isOpen() || this.dialogueBox.isActive());
    this.dialogueBox = new DialogueBox(this);
    this.challengesSolved = 0;
    this.hatCollected = false;
    this.cinematicActive = false;
    this.lastActivatedCheckpoint = null;

    this.createBackground();
    this.createSummitDecoration();
    this.loadLevel();
    this.createPlayer();
    this.drone = new Drone(this);

    this.createDeathBox();
    this.setupCamera();
    this.setupInput();
    this.setupCollisions();
    this.setupEvents();
    this.createHUD();

    // Restore checkpoint state if continuing (after HUD is ready)
    if (this.continueState) {
      this.restoreFromCheckpoint(this.continueState);
      this.continueState = null;
    }

    // Fade in
    this.cameras.main.fadeIn(800);

    // Start auto-save
    SaveManager.startAutoSave(15000);
  }

  update(): void {
    if (this.cinematicActive) return;
    if (this.pauseMenu.isOpen()) return;
    if (this.dialogueBox.isActive()) return;

    if (!this.terminalUI.isOpen()) {
      this.handlePlayerInput();
    }
    this.player.update();

    // Check if fall damage killed the player
    if (this.player.isDead) {
      this.handlePlayerDeath();
      return;
    }

    this.updateWorldObjects();
    this.terminalUI.update();
    this.trajectoryRenderer.update();
    this.drone.update();
    this.checkDroneBoarding();

    // Safety: ensure player gravity is always on when not being transported
    if (!this.drone.isCarrying()) {
      const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
      if (!body.allowGravity) {
        body.allowGravity = true;
      }
    }
    this.updateHUD();
  }

  /**
   * Create parallax-style background with magical atmosphere.
   */
  private createBackground(): void {
    const { worldWidth, worldHeight } = MAGIC_HILL_LEVEL;

    // Deep background gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0a2e, 0x0a0a2e, 0x1a1a4e, 0x1a1a4e, 1);
    bg.fillRect(0, 0, worldWidth, worldHeight);

    // Stars
    this.starfield = this.add.graphics();
    this.starfield.setDepth(0);
    for (let i = 0; i < 80; i++) {
      const x = Phaser.Math.Between(0, worldWidth);
      const y = Phaser.Math.Between(0, worldHeight * 0.6);
      const alpha = Phaser.Math.FloatBetween(0.2, 0.8);
      const size = Phaser.Math.Between(1, 2);
      this.starfield.fillStyle(0xffffff, alpha);
      this.starfield.fillCircle(x, y, size);
    }

    // Mountain silhouettes (background decoration)
    const mountains = this.add.graphics();
    mountains.setDepth(0);
    mountains.fillStyle(0x1a1a3e, 0.8);

    // Far mountain range
    mountains.beginPath();
    mountains.moveTo(0, worldHeight);
    mountains.lineTo(0, worldHeight * 0.5);
    mountains.lineTo(400, worldHeight * 0.3);
    mountains.lineTo(800, worldHeight * 0.45);
    mountains.lineTo(1200, worldHeight * 0.25);
    mountains.lineTo(1600, worldHeight * 0.35);
    mountains.lineTo(2000, worldHeight * 0.15);
    mountains.lineTo(2400, worldHeight * 0.2);
    mountains.lineTo(2800, worldHeight * 0.1);
    mountains.lineTo(3200, worldHeight * 0.3);
    mountains.lineTo(worldWidth, worldHeight);
    mountains.closePath();
    mountains.fillPath();

    // Closer mountain (darker)
    mountains.fillStyle(0x12122e, 0.9);
    mountains.beginPath();
    mountains.moveTo(0, worldHeight);
    mountains.lineTo(0, worldHeight * 0.7);
    mountains.lineTo(300, worldHeight * 0.55);
    mountains.lineTo(600, worldHeight * 0.65);
    mountains.lineTo(900, worldHeight * 0.5);
    mountains.lineTo(1200, worldHeight * 0.55);
    mountains.lineTo(1500, worldHeight * 0.4);
    mountains.lineTo(1800, worldHeight * 0.45);
    mountains.lineTo(2100, worldHeight * 0.3);
    mountains.lineTo(2400, worldHeight * 0.35);
    mountains.lineTo(2700, worldHeight * 0.2);
    mountains.lineTo(3000, worldHeight * 0.25);
    mountains.lineTo(worldWidth, worldHeight);
    mountains.closePath();
    mountains.fillPath();

    // Magical floating particles (decorative)
    const particles = this.add.graphics();
    particles.setDepth(1);
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(0, worldWidth);
      const y = Phaser.Math.Between(100, worldHeight - 200);
      const colors = [0x8844ff, 0x4488ff, 0xffaa00, 0x00ffaa];
      const color = colors[Phaser.Math.Between(0, 3)];
      particles.fillStyle(color, Phaser.Math.FloatBetween(0.1, 0.3));
      particles.fillCircle(x, y, Phaser.Math.Between(2, 5));
    }

    // Grid (subtle coordinate reference)
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x2a2a5e, 0.08);
    grid.setDepth(0);
    for (let x = 0; x < worldWidth; x += 64) {
      grid.lineBetween(x, 0, x, worldHeight);
    }
    for (let y = 0; y < worldHeight; y += 64) {
      grid.lineBetween(0, y, worldWidth, y);
    }
  }

  /**
   * Create summit area decoration: castle background (z-1) + magic hat with golden glow.
   */
  private createSummitDecoration(): void {
    const castleX = 3050;
    const castleY = -190; // Summit platform Y
    const g = this.add.graphics();
    g.setDepth(0); // Behind everything (z-1)

    // Castle silhouette (background decoration)
    // Main tower
    g.fillStyle(0x1a1a3a, 0.9);
    g.fillRect(castleX, castleY - 180, 80, 180);
    // Tower top (crenellations)
    for (let i = 0; i < 5; i++) {
      g.fillRect(castleX + i * 16, castleY - 200, 12, 20);
    }
    // Side tower left
    g.fillStyle(0x151530, 0.9);
    g.fillRect(castleX - 50, castleY - 130, 50, 130);
    for (let i = 0; i < 3; i++) {
      g.fillRect(castleX - 50 + i * 16, castleY - 145, 12, 15);
    }
    // Side tower right
    g.fillRect(castleX + 80, castleY - 150, 60, 150);
    for (let i = 0; i < 4; i++) {
      g.fillRect(castleX + 80 + i * 15, castleY - 165, 11, 15);
    }
    // Windows (dim purple light)
    g.fillStyle(0x4422aa, 0.5);
    g.fillRect(castleX + 20, castleY - 150, 16, 24);
    g.fillRect(castleX + 44, castleY - 150, 16, 24);
    g.fillRect(castleX + 20, castleY - 100, 16, 24);
    g.fillRect(castleX + 44, castleY - 100, 16, 24);
    // Door
    g.fillStyle(0x2a1a4a, 0.8);
    g.fillRect(castleX + 25, castleY - 40, 30, 40);
    g.fillStyle(0x3322aa, 0.4);
    g.fillRect(castleX + 30, castleY - 35, 20, 30);
    // Spire
    g.fillStyle(0x6030c0, 0.7);
    g.fillTriangle(castleX + 40, castleY - 240, castleX + 20, castleY - 200, castleX + 60, castleY - 200);
    // Flag
    g.fillStyle(0xffaa00, 0.8);
    g.fillRect(castleX + 39, castleY - 260, 2, 20);
    g.fillTriangle(castleX + 41, castleY - 260, castleX + 55, castleY - 253, castleX + 41, castleY - 246);

    // Magic Hat with golden pulsing glow
    const hatX = 3200;
    const hatY = castleY - 40;

    // Golden glow (pulsing) — use a tween on a graphics object
    const glowGraphics = this.add.graphics();
    glowGraphics.setDepth(8);

    // Draw static hat
    const hatGraphics = this.add.graphics();
    hatGraphics.setDepth(9);
    // Hat brim
    hatGraphics.fillStyle(0x6020c0, 1);
    hatGraphics.fillRect(hatX - 18, hatY, 36, 6);
    // Hat cone
    hatGraphics.fillStyle(0x8030e0, 1);
    hatGraphics.fillRect(hatX - 12, hatY - 24, 24, 24);
    hatGraphics.fillRect(hatX - 8, hatY - 36, 16, 14);
    hatGraphics.fillRect(hatX - 4, hatY - 42, 8, 8);
    // Hat band
    hatGraphics.fillStyle(0xffcc00, 1);
    hatGraphics.fillRect(hatX - 12, hatY - 6, 24, 4);
    // Star on hat
    hatGraphics.fillStyle(0xffffff, 1);
    hatGraphics.fillRect(hatX - 1, hatY - 4, 3, 3);

    // Pulsing golden glow effect (animated)
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      onUpdate: (tween) => {
        const v = tween.getValue();
        glowGraphics.clear();
        // Outer glow
        glowGraphics.fillStyle(0xffcc00, 0.1 + v * 0.15);
        glowGraphics.fillCircle(hatX, hatY - 20, 30 + v * 10);
        // Inner glow
        glowGraphics.fillStyle(0xffdd44, 0.15 + v * 0.1);
        glowGraphics.fillCircle(hatX, hatY - 20, 18 + v * 5);
        // Sparkles
        glowGraphics.fillStyle(0xffffff, v * 0.6);
        glowGraphics.fillCircle(hatX - 20 + v * 5, hatY - 35, 2);
        glowGraphics.fillCircle(hatX + 15 - v * 3, hatY - 10, 2);
        glowGraphics.fillCircle(hatX + 5, hatY - 45 + v * 5, 1.5);
      },
    });
  }

  private loadLevel(): void {
    this.level = this.levelLoader.load(MAGIC_HILL_LEVEL);

    // Override physics bounds to include negative Y (upper areas)
    const worldTop = -400;
    const { worldWidth, worldHeight } = MAGIC_HILL_LEVEL;
    this.physics.world.setBounds(0, worldTop, worldWidth, worldHeight - worldTop);

    this.createPlatformDepth();
  }

  /**
   * Creates dark depth columns below platforms (visual rock/earth fill).
   * Gives platforms a sense of weight and grounding.
   */
  private createPlatformDepth(): void {
    const { worldHeight } = MAGIC_HILL_LEVEL;
    const depthGraphics = this.add.graphics();
    depthGraphics.setDepth(1); // Behind platforms

    for (const pConfig of MAGIC_HILL_LEVEL.platforms) {
      if (pConfig.type === 'moving') continue; // No depth for moving platforms

      const px = pConfig.x;
      const py = pConfig.y;
      const pw = pConfig.width * 32;
      const depth = worldHeight - py; // Height of column below platform

      if (depth < 40) continue; // Skip very short ones

      // Main column body (gradient from dark to darker)
      for (let row = 0; row < depth; row += 4) {
        const shade = Math.max(0, 0.3 - (row / depth) * 0.25);
        const colorVal = Math.floor(20 + (row / depth) * 10);
        depthGraphics.fillStyle(
          Phaser.Display.Color.GetColor(colorVal, colorVal, colorVal + 10),
          shade
        );
        depthGraphics.fillRect(px, py + 16 + row, pw, 4);
      }

      // Rock texture lines (subtle horizontal cracks)
      depthGraphics.lineStyle(1, 0x1a1a2a, 0.2);
      for (let row = 32; row < depth; row += Phaser.Math.Between(24, 48)) {
        const indent = Phaser.Math.Between(2, 8);
        depthGraphics.lineBetween(
          px + indent, py + 16 + row,
          px + pw - indent, py + 16 + row
        );
      }

      // Left edge shadow
      depthGraphics.fillStyle(0x000000, 0.3);
      depthGraphics.fillRect(px, py + 16, 3, Math.min(depth, 200));

      // Right edge shadow
      depthGraphics.fillStyle(0x000000, 0.2);
      depthGraphics.fillRect(px + pw - 3, py + 16, 3, Math.min(depth, 200));
    }
  }

  /**
   * Creates an invisible deathbox at the bottom of the world.
   * If the player falls below all platforms, they die.
   */
  private createDeathBox(): void {
    const { worldWidth, worldHeight } = MAGIC_HILL_LEVEL;
    const deathZone = this.add.zone(worldWidth / 2, worldHeight + 20, worldWidth, 40);
    this.physics.add.existing(deathZone, true);
    this.physics.add.overlap(this.player.sprite, deathZone, () => {
      if (!this.player.isDead) {
        this.player.isDead = true;
        this.player.takeDamage(this.player.maxHP); // Instant death
        this.handlePlayerDeath();
      }
    });

    // Visual: dark fade at the bottom
    const fadeGraphics = this.add.graphics();
    fadeGraphics.setDepth(0);
    fadeGraphics.fillStyle(0x000000, 0.8);
    fadeGraphics.fillRect(0, worldHeight - 40, worldWidth, 60);
    fadeGraphics.fillStyle(0x000000, 0.4);
    fadeGraphics.fillRect(0, worldHeight - 80, worldWidth, 40);
  }

  /**
   * Restore game state from a saved checkpoint.
   */
  private restoreFromCheckpoint(state: CheckpointSaveState): void {
    this.player.sprite.setPosition(state.playerX, state.playerY);
    this.player.sprite.setVelocity(0, 0);
    this.player.hp = state.hp;
    this.player.energy = state.energy;
    this.challengesSolved = state.challengesSolved;
    this.lastActivatedCheckpoint = state.checkpointId;

    // Activate all checkpoints up to and including the saved one
    const checkpointOrder = MAGIC_HILL_LEVEL.checkpoints ?? [];
    for (const cp of this.level.checkpoints) {
      const cpIndex = checkpointOrder.findIndex(c => c.id === cp.id);
      const savedIndex = checkpointOrder.findIndex(c => c.id === state.checkpointId);
      if (cpIndex <= savedIndex) {
        cp.activate();
      }
    }

    this.showNotification('Progress restored', '#00ff88', 2000);
  }

  private createPlayer(): void {
    const spawn = MAGIC_HILL_LEVEL.playerSpawn;
    this.player = new Player(this, spawn.x, spawn.y);
  }

  private setupCamera(): void {
    const { worldWidth, worldHeight } = MAGIC_HILL_LEVEL;
    // World extends from Y=-400 (above summit) to worldHeight (bottom)
    const worldTop = -400;
    const totalHeight = worldHeight - worldTop;
    this.cameras.main.setBounds(0, worldTop, worldWidth, totalHeight);
    this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(40, 40);
  }

  private setupInput(): void {
    if (!this.input.keyboard) return;

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player.sprite, this.level.staticPlatforms);

    for (const mp of this.level.movingPlatforms) {
      this.physics.add.collider(this.player.sprite, mp.sprite);
    }

    for (const obstacle of this.level.obstacles) {
      this.physics.add.overlap(this.player.sprite, obstacle.zone, () => {
        this.handleObstacleContact(obstacle.config.damage ?? 5, obstacle.config.type);
      });
    }

    for (const checkpoint of this.level.checkpoints) {
      this.physics.add.overlap(this.player.sprite, checkpoint.zone, () => {
        this.handleCheckpoint(checkpoint);
      });
    }

    for (const trigger of this.level.triggers) {
      this.physics.add.overlap(this.player.sprite, trigger.zone, () => {
        this.handleTrigger(trigger);
      });
    }
  }

  private setupEvents(): void {
    EventBus.on(GameEvents.SOLUTION_VALID, this.onSolutionValid, this);
    EventBus.on(GameEvents.SOLUTION_FAILED, this.onSolutionFailed, this);
    EventBus.on(GameEvents.TERMINAL_CLOSED, this.onTerminalClosed, this);
  }

  private onSolutionValid(data: unknown): void {
    const { result, challengeId } = data as {
      challengeId: string;
      result: { trajectory: Array<{ x: number; y: number }>; goalReached: boolean };
    };

    this.challengesSolved++;
    this.player.setEmotion(EmotionalState.Success, 3000);
    this.showNotification(`Challenge solved! (${this.challengesSolved}/3) — Drone incoming!`, '#00ff66');

    // Find the terminal that was solved to get drone config
    const terminalConfig = MAGIC_HILL_LEVEL.interactives?.find(
      i => i.type === 'terminal' && i.data && (i.data.challenge as string) === challengeId
    );

    if (terminalConfig && terminalConfig.data && result.trajectory && result.trajectory.length > 1) {
      const droneMode = (terminalConfig.data.droneMode as DroneMode) ?? 'hook';
      const scale = 15;
      const originX = this.player.sprite.x + 20;
      const originY = this.player.sprite.y;

      // Find the next checkpoint as the real destination
      const checkpoints = MAGIC_HILL_LEVEL.checkpoints ?? [];
      const terminalX = terminalConfig.x;
      // Next checkpoint = first checkpoint with X > terminal X
      const nextCheckpoint = checkpoints.find(cp => cp.x > terminalX);
      const destinationX = nextCheckpoint ? nextCheckpoint.x : originX + 600;
      const destinationY = nextCheckpoint ? nextCheckpoint.y : originY;

      // Convert math trajectory to world-space path
      const worldPath = result.trajectory.map(p => ({
        x: originX + p.x * scale,
        y: originY - p.y * scale,
      }));

      // Draw permanent trajectory line (stays as guide, extends to infinity)
      this.drawPermanentTrajectory(worldPath);

      // Spawn drone after brief delay with dialogue
      this.time.delayedCall(1000, () => {
        this.drone.activate(
          this.player.sprite.x,
          this.player.sprite.y,
          droneMode,
          destinationX,
          destinationY,
          () => {
            this.player.setEmotion(EmotionalState.Success, 1500);
            this.showNotification('Transport complete!', '#00ff88');
          }
        );

        // Drone introduces itself via dialogue
        const messages: DialogueMessage[] = [
          {
            speaker: 'Drone-X1',
            text: 'System dispatch received. Transport unit online. Trajectory locked.',
            side: 'left',
          },
          {
            speaker: 'Phy-P1',
            text: 'Ally detected... Ready to board.',
            side: 'right',
          },
          {
            speaker: 'Drone-X1',
            text: droneMode === 'hook'
              ? 'Hook mode engaged. Approach for extraction.'
              : 'Platform mode active. Board when ready.',
            side: 'left',
          },
        ];
        this.dialogueBox.showDialogue(messages);
      });
    }
  }

  /**
   * Draw a permanent trajectory path in the world (stays after solving).
   */
  private drawPermanentTrajectory(worldPath: Array<{ x: number; y: number }>): void {
    const g = this.add.graphics();
    g.setDepth(3);

    // Extend trajectory beyond data points (project to "infinity")
    const extendedPath = this.extendTrajectory(worldPath, 800);

    // Main trajectory line (solid green)
    g.lineStyle(2.5, 0x00ff88, 0.6);
    g.beginPath();
    for (let i = 0; i < extendedPath.length; i++) {
      if (i === 0) g.moveTo(extendedPath[i].x, extendedPath[i].y);
      else g.lineTo(extendedPath[i].x, extendedPath[i].y);
    }
    g.strokePath();

    // Fading extension tail (the part beyond original data)
    if (extendedPath.length > worldPath.length) {
      g.lineStyle(1.5, 0x00ff88, 0.2);
      g.beginPath();
      g.moveTo(worldPath[worldPath.length - 1].x, worldPath[worldPath.length - 1].y);
      for (let i = worldPath.length; i < extendedPath.length; i++) {
        g.lineTo(extendedPath[i].x, extendedPath[i].y);
      }
      g.strokePath();
    }

    // Dots along the main path
    g.fillStyle(0x00ff88, 0.4);
    const step = Math.max(1, Math.floor(worldPath.length / 12));
    for (let i = 0; i < worldPath.length; i += step) {
      g.fillCircle(worldPath[i].x, worldPath[i].y, 3);
    }

    // Direction arrows along the path
    g.fillStyle(0x00ff88, 0.3);
    const arrowStep = Math.max(1, Math.floor(worldPath.length / 5));
    for (let i = arrowStep; i < worldPath.length - 1; i += arrowStep) {
      const dx = worldPath[i + 1].x - worldPath[i].x;
      const dy = worldPath[i + 1].y - worldPath[i].y;
      const angle = Math.atan2(dy, dx);
      const ax = worldPath[i].x + Math.cos(angle) * 5;
      const ay = worldPath[i].y + Math.sin(angle) * 5;
      g.fillTriangle(
        ax, ay,
        ax - Math.cos(angle - 0.5) * 6, ay - Math.sin(angle - 0.5) * 6,
        ax - Math.cos(angle + 0.5) * 6, ay - Math.sin(angle + 0.5) * 6
      );
    }

    this.solvedTrajectories.push(g);
  }

  /**
   * Extend a trajectory by extrapolating from the last segment.
   * Projects the curve forward so it visually continues "to infinity".
   */
  private extendTrajectory(
    path: Array<{ x: number; y: number }>,
    extraPixels: number
  ): Array<{ x: number; y: number }> {
    if (path.length < 2) return path;

    const extended = [...path];
    const last = path[path.length - 1];
    const prev = path[path.length - 2];

    // Direction of last segment
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    const segLen = Math.sqrt(dx * dx + dy * dy);
    if (segLen === 0) return extended;

    const nx = dx / segLen;
    const ny = dy / segLen;

    // Project forward in steps
    const stepSize = 10;
    const steps = Math.floor(extraPixels / stepSize);
    for (let i = 1; i <= steps; i++) {
      extended.push({
        x: last.x + nx * stepSize * i,
        y: last.y + ny * stepSize * i,
      });
    }

    return extended;
  }

  /**
   * Check if player is near the drone and auto-board.
   */
  private checkDroneBoarding(): void {
    if (!this.drone.isReadyToBoard()) return;

    const dist = Phaser.Math.Distance.Between(
      this.player.sprite.x, this.player.sprite.y,
      this.drone.sprite.x, this.drone.sprite.y
    );

    if (dist < 50) {
      this.drone.startTransport(this.player.sprite);
      this.player.setEmotion(EmotionalState.Processing, 0);
      this.showNotification('Transporting...', '#4488ff');
    }
  }

  private onSolutionFailed(): void {
    this.player.setEmotion(EmotionalState.Confused, 2000);
  }

  private onTerminalClosed(): void {
    this.player.setEmotion(EmotionalState.Normal);
  }

  private handlePlayerInput(): void {
    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      this.player.moveLeft();
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      this.player.moveRight();
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
        Phaser.Input.Keyboard.JustDown(this.wasd.W) ||
        Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
      this.player.jump();
    }

    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      this.handleInteraction();
    }
  }

  private updateWorldObjects(): void {
    for (const mp of this.level.movingPlatforms) {
      mp.update();
    }
    for (const cp of this.level.checkpoints) {
      cp.update();
    }
    for (const interactive of this.level.interactives) {
      interactive.update(this.player.sprite.x, this.player.sprite.y);
    }
  }

  private handleObstacleContact(damage: number, type?: string): void {
    if (type === 'spike') {
      // Spikes deal direct HP damage (one hit per contact, cooldown via emotion state)
      if (this.player.emotionalState !== EmotionalState.Danger) {
        const died = this.player.takeDamage(Math.ceil(damage / 5));
        if (died) {
          this.handlePlayerDeath();
        }
      }
    } else {
      // Energy drain obstacles
      this.player.consumeEnergy(damage * this.game.loop.delta * 0.001);
    }

    // Check death from fall damage too
    if (this.player.isDead) {
      this.handlePlayerDeath();
    }
  }

  private handlePlayerDeath(): void {
    if (this.cinematicActive) return; // Don't show death during cinematic
    this.cinematicActive = true; // Block input
    this.player.sprite.setVelocity(0, 0);

    // Brief delay before showing death screen
    this.time.delayedCall(600, () => {
      this.showDeathScreen();
    });
  }

  /**
   * Game Over screen with empty stars and retry/quit options.
   */
  private showDeathScreen(): void {
    const { width, height } = this.cameras.main;

    // Full overlay
    const overlay = this.add.graphics();
    overlay.setScrollFactor(0).setDepth(400);
    overlay.fillStyle(0x0a0010, 0.88);
    overlay.fillRect(0, 0, width, height);

    // Vignette effect
    overlay.fillStyle(0x000000, 0.4);
    overlay.fillRect(0, 0, width, 80);
    overlay.fillRect(0, height - 80, width, 80);

    // "SYSTEM FAILURE" title
    const titleText = this.add.text(width / 2, height / 2 - 100, 'SYSTEM FAILURE', {
      fontFamily: 'monospace', fontSize: '24px', color: '#ff3333',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

    // Flicker effect on title
    this.tweens.add({
      targets: titleText,
      alpha: { from: 1, to: 0.4 },
      duration: 300,
      yoyo: true,
      repeat: 2,
    });

    // Subtitle
    this.add.text(width / 2, height / 2 - 70, 'Phy-P1 critical damage — mission failed', {
      fontFamily: 'monospace', fontSize: '10px', color: '#aa4444',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

    // Empty stars (what you didn't achieve)
    const starY = height / 2 - 30;
    for (let i = 0; i < 5; i++) {
      const starX = width / 2 - 60 + i * 30;
      this.add.text(starX, starY, '☆', {
        fontFamily: 'monospace', fontSize: '22px', color: '#333355',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(401);
    }

    // Stats
    this.add.text(width / 2, height / 2 + 20, [
      `Challenges Solved: ${this.challengesSolved}/3`,
      `Checkpoints Reached: ${this.lastActivatedCheckpoint ? '✓' : '—'}`,
    ].join('\n'), {
      fontFamily: 'monospace', fontSize: '10px', color: '#888899',
      align: 'center', lineSpacing: 4,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(401);

    // Options
    const retryText = this.add.text(width / 2, height / 2 + 80, '[R]  Retry Mission', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffaa00',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

    const quitText = this.add.text(width / 2, height / 2 + 110, '[Q]  Quit to Menu', {
      fontFamily: 'monospace', fontSize: '12px', color: '#888899',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

    // Blink on retry
    this.tweens.add({
      targets: retryText,
      alpha: { from: 1, to: 0.5 },
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    // Input handlers for death screen
    const handleDeathInput = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'r') {
        this.input.keyboard?.off('keydown', handleDeathInput);
        this.cleanupAndRestart();
      } else if (event.key.toLowerCase() === 'q') {
        this.input.keyboard?.off('keydown', handleDeathInput);
        this.cleanupAndQuit();
      }
    };

    // Delay input so player doesn't accidentally press immediately
    this.time.delayedCall(800, () => {
      this.input.keyboard?.on('keydown', handleDeathInput);
    });

    // Suppress unused var warnings
    void quitText;
  }

  private cleanupAndRestart(): void {
    EventBus.off(GameEvents.SOLUTION_VALID, this.onSolutionValid, this);
    EventBus.off(GameEvents.SOLUTION_FAILED, this.onSolutionFailed, this);
    EventBus.off(GameEvents.TERMINAL_CLOSED, this.onTerminalClosed, this);
    SaveManager.stopAutoSave();
    this.scene.restart();
  }

  private cleanupAndQuit(): void {
    EventBus.off(GameEvents.SOLUTION_VALID, this.onSolutionValid, this);
    EventBus.off(GameEvents.SOLUTION_FAILED, this.onSolutionFailed, this);
    EventBus.off(GameEvents.TERMINAL_CLOSED, this.onTerminalClosed, this);
    SaveManager.stopAutoSave();
    this.scene.start('BootScene');
  }

  private handleCheckpoint(checkpoint: { activate: () => void; activated: boolean; id: string }): void {
    if (!checkpoint.activated) {
      checkpoint.activate();
      this.lastActivatedCheckpoint = checkpoint.id;
      this.player.setEmotion(EmotionalState.Success, 1000);
      this.showNotification('Checkpoint activated — progress saved', '#00ff88');

      // Save full game state at this checkpoint
      const state: CheckpointSaveState = {
        levelId: 'magic_hill',
        checkpointId: checkpoint.id,
        playerX: this.player.sprite.x,
        playerY: this.player.sprite.y,
        hp: this.player.hp,
        energy: this.player.energy,
        challengesSolved: this.challengesSolved,
        timestamp: Date.now(),
      };
      SaveManager.setCheckpoint('magic_hill', checkpoint.id);
      SaveManager.saveCheckpointState(state);
    }
  }

  private handleTrigger(trigger: { tryTrigger: () => { eventName: string; data: Record<string, unknown> } | null }): void {
    const result = trigger.tryTrigger();
    if (!result) return;

    if (result.eventName === 'hat_reached' && !this.hatCollected) {
      this.hatCollected = true;
      this.startHatCinematic();
    } else if (result.eventName === 'level_intro') {
      this.player.setEmotion(EmotionalState.Alert, 0);
      const messages: DialogueMessage[] = [
        {
          speaker: 'Transmission',
          text: result.data.message as string,
          side: 'left',
        },
        {
          speaker: 'Phy-P1',
          text: 'Processing... Mission accepted.',
          side: 'right',
        },
      ];
      this.dialogueBox.showDialogue(messages, () => {
        this.player.setEmotion(EmotionalState.Normal);
      });
    } else if (result.eventName === 'challenge_hint') {
      this.player.setEmotion(EmotionalState.Alert, 0);
      const messages: DialogueMessage[] = [
        {
          speaker: 'System',
          text: result.data.message as string,
          side: 'left',
        },
        {
          speaker: 'Phy-P1',
          text: 'Analyzing... Searching for solution.',
          side: 'right',
        },
      ];
      this.dialogueBox.showDialogue(messages, () => {
        this.player.setEmotion(EmotionalState.Normal);
      });
    }
  }

  private handleInteraction(): void {
    if (this.terminalUI.isOpen()) return;

    for (const interactive of this.level.interactives) {
      if (!interactive.isPlayerNear) continue;

      const result = interactive.interact();

      if (result.type === 'terminal') {
        const d = result.data;
        const challenge: ChallengeContext = {
          id: d.challenge as string,
          concept: d.concept as string ?? 'functions',
          allowedOperations: d.allowedOperations as string[] ?? ['+', '-', '*', '^'],
          objective: d.objective as string ?? 'Reach the target',
          targetPoints: [{ x: d.targetX as number ?? 5, y: d.targetY as number ?? 5 }],
          xRange: d.xRange as { min: number; max: number; step: number } ?? { min: 0, max: 10, step: 0.5 },
        };
        this.terminalUI.setTutorialMode(this.pauseMenu.isTutorialMode());
        this.terminalUI.setPreviewOrigin(this.player.sprite.x + 20, this.player.sprite.y - 10);
        this.terminalUI.open(challenge);
        this.player.setEmotion(EmotionalState.Processing, 0);
      } else if (result.type === 'item') {
        if (result.data.isMagicHat) {
          // Hat interaction handled by trigger zone
          return;
        }
        const energy = result.data.restoreEnergy as number;
        if (energy) {
          this.player.restoreEnergy(energy);
          this.showNotification(`Energy +${energy}`, '#00ffaa', 1500);
        }
      }
      break;
    }
  }

  /**
   * Play the "Hat Activation" cinematic sequence.
   * Duration: ~10 seconds.
   */
  private startHatCinematic(): void {
    this.cinematicActive = true;
    this.player.sprite.setVelocity(0, 0);
    this.player.setEmotion(EmotionalState.Alert, 0);
    EventBus.emit(GameEvents.CINEMATIC_STARTED, { id: 'hat_activation' });

    const { width, height } = this.cameras.main;

    // Cinematic overlay
    const overlay = this.add.graphics();
    overlay.setScrollFactor(0).setDepth(300);
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, width, height);
    // Letterbox bars
    overlay.fillStyle(0x000000, 1);
    overlay.fillRect(0, 0, width, 60);
    overlay.fillRect(0, height - 60, width, 60);

    // Step 1: Focus on robot (0s)
    const titleText = this.add.text(width / 2, 30, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#aaaacc',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(301);

    // Step 2: Hat floats (2s)
    this.time.delayedCall(1500, () => {
      titleText.setText('Something is happening...');
      this.player.setEmotion(EmotionalState.Processing, 0);
    });

    // Step 3: Mathematical symbols appear (4s)
    this.time.delayedCall(3500, () => {
      titleText.setText('Mathematical energy detected');
      this.cameras.main.shake(200, 0.005);
    });

    // Step 4: Robot changes (5.5s)
    this.time.delayedCall(5000, () => {
      this.player.setEmotion(EmotionalState.Success, 0);
      titleText.setText('[ FUNCTION POWER ACQUIRED ]');
      titleText.setColor('#00ff88');
    });

    // Step 5: Wizard appears (7s)
    const wizardText = this.add.text(width / 2, height - 90, '', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ff4444',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(301);

    this.time.delayedCall(7000, () => {
      wizardText.setText('"HEY! THAT DOES NOT BELONG TO YOU!"');
      this.cameras.main.shake(300, 0.008);
      this.player.setEmotion(EmotionalState.Danger, 0);
    });

    // Step 6: End cinematic, show results (10s)
    this.time.delayedCall(10000, () => {
      overlay.destroy();
      titleText.destroy();
      wizardText.destroy();
      this.cinematicActive = false;
      this.player.setEmotion(EmotionalState.Normal);
      EventBus.emit(GameEvents.CINEMATIC_ENDED, { id: 'hat_activation' });
      this.showLevelComplete();
    });
  }

  /**
   * Show level completion screen with star evaluation.
   */
  private showLevelComplete(): void {
    const { width, height } = this.cameras.main;

    // Calculate stars based on performance
    const energyBonus = this.player.getEnergyPercent() > 0.5 ? 1 : 0;
    const challengeBonus = this.challengesSolved >= 3 ? 1 : 0;
    const stars = Math.min(5, 2 + energyBonus + challengeBonus + (this.challengesSolved >= 2 ? 1 : 0));

    // Save progress
    SaveManager.completeLevel('magic_hill', stars);
    SaveManager.addTokens(stars * 25);
    SaveManager.clearCheckpointState(); // Level done, no need to continue

    // Results overlay
    const overlay = this.add.graphics();
    overlay.setScrollFactor(0).setDepth(400);
    overlay.fillStyle(0x0a0a2e, 0.92);
    overlay.fillRoundedRect(width / 2 - 200, height / 2 - 150, 400, 300, 12);
    overlay.lineStyle(2, 0x00ff88, 0.8);
    overlay.strokeRoundedRect(width / 2 - 200, height / 2 - 150, 400, 300, 12);

    // Title
    this.add.text(width / 2, height / 2 - 120, 'LEVEL COMPLETE', {
      fontFamily: 'monospace', fontSize: '20px', color: '#00ff88',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

    this.add.text(width / 2, height / 2 - 90, 'The Wizard Hill', {
      fontFamily: 'monospace', fontSize: '14px', color: '#aaaacc',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

    // Stars animation
    const starY = height / 2 - 40;
    for (let i = 0; i < 5; i++) {
      const starX = width / 2 - 60 + i * 30;
      const filled = i < stars;
      this.time.delayedCall(300 + i * 200, () => {
        const starText = this.add.text(starX, starY, '★', {
          fontFamily: 'monospace',
          fontSize: '24px',
          color: filled ? '#ffaa00' : '#333355',
        }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

        if (filled) {
          this.tweens.add({
            targets: starText,
            scale: { from: 2, to: 1 },
            duration: 300,
            ease: 'Back.easeOut',
          });
        }
      });
    }

    // Stats
    const statsY = height / 2 + 20;
    this.add.text(width / 2, statsY, [
      `Challenges Solved: ${this.challengesSolved}/3`,
      `Energy Remaining: ${Math.round(this.player.energy)}%`,
      `Tokens Earned: +${stars * 25}`,
    ].join('\n'), {
      fontFamily: 'monospace', fontSize: '11px', color: '#aaaacc',
      align: 'center', lineSpacing: 6,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(401);

    // Continue prompt
    this.time.delayedCall(2500, () => {
      const continueText = this.add.text(width / 2, height / 2 + 120, '[Press any key to continue]', {
        fontFamily: 'monospace', fontSize: '10px', color: '#666688',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(401);

      // Blink effect
      this.tweens.add({
        targets: continueText,
        alpha: { from: 1, to: 0.3 },
        duration: 800,
        yoyo: true,
        repeat: -1,
      });

      this.input.keyboard?.once('keydown', () => {
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.startEscapeCinematic();
        });
      });
    });
  }

  /**
   * End-of-level cinematic: Wizard appears from left, robot startles and drops hat,
   * hat falls back enchanting the robot, wizard threatens, robot escapes to cliff,
   * calls drone, flies into cave.
   */
  private startEscapeCinematic(): void {
    EventBus.off(GameEvents.SOLUTION_VALID, this.onSolutionValid, this);
    EventBus.off(GameEvents.SOLUTION_FAILED, this.onSolutionFailed, this);
    EventBus.off(GameEvents.TERMINAL_CLOSED, this.onTerminalClosed, this);
    SaveManager.stopAutoSave();
    this.cinematicActive = true;

    const { width, height } = this.cameras.main;
    this.cameras.main.fadeIn(500);
    this.cameras.main.stopFollow();

    const groundY = height / 2 + 100;

    // ── Backdrop ──
    const bg = this.add.graphics().setScrollFactor(0).setDepth(500);
    bg.fillStyle(0x0a0a1e, 1);
    bg.fillRect(0, 0, width, height);
    bg.fillStyle(0x1a1a3a, 1);
    bg.fillRect(0, groundY, width, height - groundY);
    bg.lineStyle(1, 0x3a3a5a, 0.5);
    bg.lineBetween(0, groundY, width, groundY);

    // Letterbox
    const lb = this.add.graphics().setScrollFactor(0).setDepth(700);
    lb.fillStyle(0x000000, 1);
    lb.fillRect(0, 0, width, 45);
    lb.fillRect(0, height - 45, width, 45);

    // ── Characters ──
    const robotPos = { x: width / 2 + 80, y: groundY - 16 };
    const robot = this.add.graphics().setScrollFactor(0).setDepth(520);
    const hatObj = this.add.graphics().setScrollFactor(0).setDepth(525);
    const auraObj = this.add.graphics().setScrollFactor(0).setDepth(515);
    const wizard = this.add.graphics().setScrollFactor(0).setDepth(520);

    const drawRobot = (eyeColor: number) => {
      robot.clear();
      robot.fillStyle(0x4a4a6a, 1);
      robot.fillRect(robotPos.x - 16, robotPos.y - 16, 32, 32);
      robot.fillStyle(0x000000, 1);
      robot.fillRect(robotPos.x - 12, robotPos.y - 12, 24, 14);
      robot.fillStyle(eyeColor, 1);
      robot.fillRect(robotPos.x - 8, robotPos.y - 8, 5, 5);
      robot.fillRect(robotPos.x + 3, robotPos.y - 8, 5, 5);
    };

    const drawHat = (x: number, y: number) => {
      hatObj.clear();
      hatObj.fillStyle(0x8030e0, 1);
      hatObj.fillRect(x - 10, y - 18, 20, 18);
      hatObj.fillRect(x - 6, y - 24, 12, 8);
      hatObj.fillStyle(0x6020c0, 1);
      hatObj.fillRect(x - 14, y, 28, 5);
      hatObj.fillStyle(0xffcc00, 1);
      hatObj.fillRect(x - 10, y - 3, 20, 3);
    };

    const drawWizard = (wx: number) => {
      wizard.clear();
      wizard.fillStyle(0x5020a0, 1);
      wizard.fillRect(wx - 16, groundY - 50, 32, 50);
      wizard.fillStyle(0x8030d0, 1);
      wizard.fillRect(wx - 12, groundY - 74, 24, 26);
      wizard.fillRect(wx - 8, groundY - 82, 16, 10);
      wizard.fillStyle(0xff2222, 1);
      wizard.fillRect(wx - 7, groundY - 40, 5, 5);
      wizard.fillRect(wx + 2, groundY - 40, 5, 5);
      wizard.fillStyle(0xffcc00, 1);
      wizard.fillRect(wx - 12, groundY - 50, 24, 3);
    };

    // Initial state: robot holding hat
    drawRobot(0xffffff);
    drawHat(robotPos.x, robotPos.y - 24);

    // ═══ 0.5s: Wizard enters from LEFT ═══
    const wizPos = { x: -40 };
    this.time.delayedCall(500, () => {
      this.tweens.add({
        targets: wizPos,
        x: width / 2 - 100,
        duration: 1200,
        ease: 'Sine.easeOut',
        onUpdate: () => drawWizard(wizPos.x),
      });
    });

    // ═══ 2s: Wizard dialogue ═══
    this.time.delayedCall(2000, () => {
      this.dialogueBox.showDialogue([
        { speaker: 'Wizard', text: 'YOU! That hat belongs to ME! I will catch you, little robot!', side: 'left' },
      ]);
    });

    // ═══ 4.5s: Robot startled — jumps and drops hat ═══
    this.time.delayedCall(4500, () => {
      drawRobot(0xff3333); // Scared red eyes

      // Robot jumps up
      this.tweens.add({
        targets: robotPos,
        y: groundY - 60,
        duration: 300,
        yoyo: true,
        ease: 'Quad.easeOut',
        onUpdate: () => drawRobot(0xff3333),
      });

      // Hat flies up and falls back down onto robot's head
      const hatPos = { x: robotPos.x, y: robotPos.y - 24 };
      this.tweens.add({
        targets: hatPos,
        y: robotPos.y - 80,
        duration: 400,
        yoyo: true,
        ease: 'Quad.easeOut',
        onUpdate: () => drawHat(hatPos.x, hatPos.y),
        onComplete: () => {
          // Hat lands on robot's head → enchantment!
          drawHat(robotPos.x, robotPos.y - 24);
          this.startEnchantmentAura(auraObj, robotPos);
        },
      });
    });

    // ═══ 6s: Enchantment dialogue ═══
    this.time.delayedCall(6000, () => {
      drawRobot(0xffff00); // Alert yellow eyes
      this.dialogueBox.showDialogue([
        { speaker: 'Phy-P1', text: '...! Something changed... Power detected!', side: 'right' },
        { speaker: 'Wizard', text: 'NO! The hat chose YOU?! Give it back NOW!', side: 'left' },
        { speaker: 'Phy-P1', text: 'Danger detected! Initiating escape protocol!', side: 'right' },
      ]);
    });

    // ═══ 11s: Robot runs right toward cliff ═══
    this.time.delayedCall(11000, () => {
      auraObj.clear();
      drawRobot(0xff3333);

      // Draw cliff on right side
      bg.fillStyle(0x000000, 1);
      bg.fillRect(width - 60, groundY, 60, height - groundY);
      bg.lineStyle(2, 0x4a4a6a, 0.6);
      bg.lineBetween(width - 60, groundY, width - 60, height);

      this.tweens.add({
        targets: robotPos,
        x: width - 90,
        duration: 2000,
        ease: 'Quad.easeIn',
        onUpdate: () => {
          drawRobot(0xff3333);
          drawHat(robotPos.x, robotPos.y - 24);
        },
      });
    });

    // ═══ 13s: Robot at cliff edge, calls drone ═══
    this.time.delayedCall(13000, () => {
      drawRobot(0xff8800);
      this.dialogueBox.showDialogue([
        { speaker: 'Phy-P1', text: 'Dead end... Calling ally! Drone-X1, respond!', side: 'right' },
        { speaker: 'Drone-X1', text: 'Extraction confirmed. Hold on tight!', side: 'left' },
      ]);
    });

    // ═══ 16s: Drone descends and grabs robot ═══
    this.time.delayedCall(16000, () => {
      const droneGfx = this.add.graphics().setScrollFactor(0).setDepth(530);
      const dronePos = { x: robotPos.x, y: -40 };

      const drawDrone = () => {
        droneGfx.clear();
        droneGfx.fillStyle(0x3a3a5a, 1);
        droneGfx.fillRect(dronePos.x - 24, dronePos.y - 12, 48, 24);
        droneGfx.fillStyle(0x000000, 1);
        droneGfx.fillRect(dronePos.x - 12, dronePos.y - 8, 24, 14);
        droneGfx.fillStyle(0x00ff66, 1);
        droneGfx.fillRect(dronePos.x - 8, dronePos.y - 4, 5, 5);
        droneGfx.fillRect(dronePos.x + 3, dronePos.y - 4, 5, 5);
        droneGfx.fillStyle(0xff8800, 0.8);
        droneGfx.fillRect(dronePos.x - 22, dronePos.y + 12, 4, 6);
        droneGfx.fillRect(dronePos.x + 18, dronePos.y + 12, 4, 6);
        // Hook line
        droneGfx.lineStyle(2, 0x888899, 0.8);
        droneGfx.lineBetween(dronePos.x, dronePos.y + 12, robotPos.x, robotPos.y - 16);
      };

      // Drone descends
      this.tweens.add({
        targets: dronePos,
        y: robotPos.y - 55,
        duration: 1500,
        ease: 'Sine.easeOut',
        onUpdate: () => drawDrone(),
        onComplete: () => {
          // Drone carries robot off-screen (to the right, into cave-like exit)
          this.time.delayedCall(500, () => {
            // Draw cave entrance
            bg.fillStyle(0x050510, 1);
            bg.fillCircle(width + 30, groundY - 40, 70);

            this.tweens.add({
              targets: [dronePos, robotPos],
              x: width + 120,
              duration: 2500,
              ease: 'Sine.easeIn',
              onUpdate: () => {
                robotPos.x = dronePos.x;
                drawDrone();
                drawRobot(0x4488ff);
                drawHat(robotPos.x, robotPos.y - 24);
              },
            });
            this.tweens.add({
              targets: dronePos,
              y: groundY - 80,
              duration: 2500,
              ease: 'Sine.easeInOut',
              onUpdate: () => {
                robotPos.y = dronePos.y + 40;
                drawDrone();
              },
            });

            // ═══ End: fade to "To be continued..." ═══
            this.time.delayedCall(2800, () => {
              const endText = this.add.text(width / 2, height / 2, 'To be continued...', {
                fontFamily: 'monospace', fontSize: '18px', color: '#8844ff',
              }).setOrigin(0.5).setScrollFactor(0).setDepth(800).setAlpha(0);

              this.tweens.add({ targets: endText, alpha: 1, duration: 1000 });

              this.time.delayedCall(3500, () => {
                this.cameras.main.fadeOut(1000, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', () => {
                  this.scene.start('BootScene');
                });
              });
            });
          });
        },
      });
    });
  }

  /**
   * Pulsing golden enchantment aura around the robot.
   */
  private startEnchantmentAura(
    auraGfx: Phaser.GameObjects.Graphics,
    pos: { x: number; y: number }
  ): void {
    this.tweens.addCounter({
      from: 0, to: 1, duration: 800, yoyo: true, repeat: 3,
      onUpdate: (tween) => {
        const v = tween.getValue();
        auraGfx.clear();
        // Outer golden glow
        auraGfx.fillStyle(0xffcc00, 0.15 + v * 0.2);
        auraGfx.fillCircle(pos.x, pos.y - 10, 30 + v * 12);
        // Inner bright glow
        auraGfx.fillStyle(0xffdd44, 0.2 + v * 0.15);
        auraGfx.fillCircle(pos.x, pos.y - 10, 18 + v * 6);
        // Sparkles
        auraGfx.fillStyle(0xffffff, v * 0.8);
        auraGfx.fillCircle(pos.x - 20 + v * 8, pos.y - 30, 2);
        auraGfx.fillCircle(pos.x + 18 - v * 5, pos.y + 5, 2);
        auraGfx.fillCircle(pos.x + 5, pos.y - 40 + v * 10, 1.5);
        auraGfx.fillCircle(pos.x - 12, pos.y - 5 - v * 8, 1.5);
      },
      onComplete: () => auraGfx.clear(),
    });
  }

  /**
   * Show a notification message on screen.
   */
  private showNotification(message: string, color: string = '#ffffff', duration: number = 2500): void {
    this.notificationText.setText(message);
    this.notificationText.setColor(color);
    this.notificationText.setAlpha(1);
    this.notificationText.setVisible(true);

    if (this.notificationTimer) {
      this.notificationTimer.destroy();
    }

    this.notificationTimer = this.time.delayedCall(duration, () => {
      this.tweens.add({
        targets: this.notificationText,
        alpha: 0,
        duration: 500,
        onComplete: () => this.notificationText.setVisible(false),
      });
    });
  }

  private createHUD(): void {
    const { width } = this.cameras.main;

    // Level title
    this.add.text(16, 16, 'THE WIZARD HILL', {
      fontFamily: 'monospace', fontSize: '12px', color: '#8844ff',
    }).setScrollFactor(0).setDepth(100);

    // Controls
    this.add.text(16, 34, 'WASD: Move | Space: Jump | E: Interact', {
      fontFamily: 'monospace', fontSize: '9px', color: '#555577',
    }).setScrollFactor(0).setDepth(100);

    // Energy bar
    this.energyBar = this.add.graphics();
    this.energyBar.setScrollFactor(0).setDepth(100);

    // Challenge counter
    this.challengeCounter = this.add.text(width - 16, 16, 'Challenges: 0/3', {
      fontFamily: 'monospace', fontSize: '11px', color: '#ffaa00',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    // State text
    this.stateText = this.add.text(16, 78, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#888899',
    }).setScrollFactor(0).setDepth(100);

    // Notification text (center screen)
    this.notificationText = this.add.text(width / 2, 80, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff',
      align: 'center', wordWrap: { width: 500 },
      backgroundColor: '#000000aa', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(150).setVisible(false);
  }

  private updateHUD(): void {
    this.energyBar.clear();

    // ── HP BAR (10 blocks) ──
    const hpX = 16, hpY = 50;
    const blockW = 11, blockH = 10, blockGap = 2;
    const totalBlocks = this.player.maxHP;
    const filledBlocks = this.player.hp;

    for (let i = 0; i < totalBlocks; i++) {
      const bx = hpX + i * (blockW + blockGap);
      if (i < filledBlocks) {
        // Filled block — color changes by HP level
        const hpColor = filledBlocks > 6 ? 0x00ff66 : filledBlocks > 3 ? 0xffaa00 : 0xff3333;
        this.energyBar.fillStyle(hpColor, 0.9);
        this.energyBar.fillRect(bx, hpY, blockW, blockH);
      } else {
        // Empty block
        this.energyBar.fillStyle(0x222233, 0.6);
        this.energyBar.fillRect(bx, hpY, blockW, blockH);
      }
      this.energyBar.lineStyle(1, 0x3a3a5a, 0.5);
      this.energyBar.strokeRect(bx, hpY, blockW, blockH);
    }

    // HP label
    this.energyBar.fillStyle(0xffffff, 0.5);
    // Small indicator next to bar via text (handled by stateText below)

    // ── ENERGY BAR (below HP) ──
    const eX = 16, eY = 66, eW = 100, eH = 6;
    this.energyBar.fillStyle(0x222233, 0.6);
    this.energyBar.fillRect(eX, eY, eW, eH);
    const pct = this.player.getEnergyPercent();
    this.energyBar.fillStyle(0x4488ff, 0.8);
    this.energyBar.fillRect(eX, eY, eW * pct, eH);
    this.energyBar.lineStyle(1, 0x3a3a5a, 0.4);
    this.energyBar.strokeRect(eX, eY, eW, eH);

    // Challenge counter
    this.challengeCounter.setText(`Challenges: ${this.challengesSolved}/3`);

    // State text
    this.stateText.setText(`HP: ${this.player.hp}/${this.player.maxHP} | Energy: ${Math.round(this.player.energy)}`);
  }
}
