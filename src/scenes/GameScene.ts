import Phaser from 'phaser';
import { Player, EmotionalState } from '../entities/Player';
import { LevelLoader, LoadedLevel } from '../systems/LevelLoader';
import { TEST_LEVEL } from '../data/levels/test-level';
import { TerminalUI } from '../ui/TerminalUI';
import { TrajectoryRenderer } from '../ui/TrajectoryRenderer';
import { PauseMenu } from '../ui/PauseMenu';
import { ChallengeContext } from '../math-engine';
import { EventBus, GameEvents } from '../systems/EventBus';

/**
 * GameScene - Main gameplay scene.
 * Uses LevelLoader to construct worlds from data and manages player interaction.
 */
export class GameScene extends Phaser.Scene {
  private player!: Player;
  private level!: LoadedLevel;
  private levelLoader!: LevelLoader;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private interactKey!: Phaser.Input.Keyboard.Key;
  private terminalUI!: TerminalUI;
  private trajectoryRenderer!: TrajectoryRenderer;
  private pauseMenu!: PauseMenu;

  // HUD elements
  private energyBar!: Phaser.GameObjects.Graphics;
  private stateText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.levelLoader = new LevelLoader(this);
    this.terminalUI = new TerminalUI(this);
    this.trajectoryRenderer = new TrajectoryRenderer(this);
    this.pauseMenu = new PauseMenu(this);
    this.pauseMenu.setBlockCheck(() => this.terminalUI.isOpen());

    this.createWorld();
    this.loadLevel();
    this.createPlayer();
    this.setupCamera();
    this.setupInput();
    this.setupCollisions();
    this.setupEvents();
    this.createHUD();
  }

  update(): void {
    if (this.pauseMenu.isOpen()) return;

    // Don't process player input while terminal is open
    if (!this.terminalUI.isOpen()) {
      this.handlePlayerInput();
    }
    this.player.update();
    this.updateWorldObjects();
    this.terminalUI.update();
    this.trajectoryRenderer.update();
    this.updateHUD();
  }

  /**
   * Creates background decoration.
   */
  private createWorld(): void {
    const gridGraphics = this.add.graphics();
    gridGraphics.lineStyle(1, 0x2a2a4e, 0.15);
    for (let x = 0; x < TEST_LEVEL.worldWidth; x += 64) {
      gridGraphics.lineBetween(x, 0, x, TEST_LEVEL.worldHeight);
    }
    for (let y = 0; y < TEST_LEVEL.worldHeight; y += 64) {
      gridGraphics.lineBetween(0, y, TEST_LEVEL.worldWidth, y);
    }
  }

  /**
   * Load level from data configuration.
   */
  private loadLevel(): void {
    this.level = this.levelLoader.load(TEST_LEVEL);
  }

  /**
   * Creates the player entity.
   */
  private createPlayer(): void {
    const spawn = TEST_LEVEL.playerSpawn;
    this.player = new Player(this, spawn.x, spawn.y);
  }

  /**
   * Configures camera to follow the player.
   */
  private setupCamera(): void {
    this.cameras.main.setBounds(0, 0, TEST_LEVEL.worldWidth, TEST_LEVEL.worldHeight);
    this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(50, 50);
  }

  /**
   * Sets up keyboard input.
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
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    // Debug emotion keys
    this.input.keyboard.on('keydown-ONE', () => this.player.setEmotion(EmotionalState.Normal));
    this.input.keyboard.on('keydown-TWO', () => this.player.setEmotion(EmotionalState.Alert, 2000));
    this.input.keyboard.on('keydown-THREE', () => this.player.setEmotion(EmotionalState.Danger, 2000));
    this.input.keyboard.on('keydown-FOUR', () => this.player.setEmotion(EmotionalState.Confused, 2000));
    this.input.keyboard.on('keydown-FIVE', () => this.player.setEmotion(EmotionalState.Success, 2000));
    this.input.keyboard.on('keydown-SIX', () => this.player.setEmotion(EmotionalState.Processing, 2000));
  }

  /**
   * Sets up physics collisions and overlaps.
   */
  private setupCollisions(): void {
    // Player vs static platforms
    this.physics.add.collider(this.player.sprite, this.level.staticPlatforms);

    // Player vs moving platforms
    for (const mp of this.level.movingPlatforms) {
      this.physics.add.collider(this.player.sprite, mp.sprite);
    }

    // Player vs obstacles (overlap)
    for (const obstacle of this.level.obstacles) {
      this.physics.add.overlap(this.player.sprite, obstacle.zone, () => {
        this.handleObstacleContact(obstacle.config.damage ?? 5);
      });
    }

    // Player vs checkpoints (overlap)
    for (const checkpoint of this.level.checkpoints) {
      this.physics.add.overlap(this.player.sprite, checkpoint.zone, () => {
        this.handleCheckpointReach(checkpoint);
      });
    }

    // Player vs triggers (overlap)
    for (const trigger of this.level.triggers) {
      this.physics.add.overlap(this.player.sprite, trigger.zone, () => {
        this.handleTrigger(trigger);
      });
    }

    // Player vs interactives (overlap for proximity detection)
    for (const interactive of this.level.interactives) {
      this.physics.add.overlap(this.player.sprite, interactive.zone, () => {
        // Proximity handled in interactive.update()
      });
    }
  }

  /**
   * Handles player input each frame.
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

    // Interact
    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      this.handleInteraction();
    }
  }

  /**
   * Update all world objects that need per-frame updates.
   */
  private updateWorldObjects(): void {
    // Moving platforms
    for (const mp of this.level.movingPlatforms) {
      mp.update();
    }

    // Checkpoints
    for (const cp of this.level.checkpoints) {
      cp.update();
    }

    // Interactives (need player position for proximity)
    for (const interactive of this.level.interactives) {
      interactive.update(this.player.sprite.x, this.player.sprite.y);
    }
  }

  /**
   * Handle obstacle damage.
   */
  private handleObstacleContact(damage: number): void {
    this.player.consumeEnergy(damage * this.game.loop.delta * 0.001);
  }

  /**
   * Handle checkpoint activation.
   */
  private handleCheckpointReach(checkpoint: { activate: () => void; activated: boolean; id: string }): void {
    if (!checkpoint.activated) {
      checkpoint.activate();
      this.player.setEmotion(EmotionalState.Success, 1500);
    }
  }

  /**
   * Handle trigger zone activation.
   */
  private handleTrigger(trigger: { tryTrigger: () => { eventName: string; data: Record<string, unknown> } | null }): void {
    const result = trigger.tryTrigger();
    if (result) {
      console.log(`[Event] ${result.eventName}`, result.data);
      this.player.setEmotion(EmotionalState.Alert, 1500);
    }
  }

  /**
   * Handle interaction with nearby objects.
   */
  private handleInteraction(): void {
    if (this.terminalUI.isOpen()) return;

    for (const interactive of this.level.interactives) {
      if (interactive.isPlayerNear) {
        const result = interactive.interact();

        if (result.type === 'terminal') {
          // Open mathematical terminal with challenge data
          const challenge: ChallengeContext = {
            id: result.data.challenge as string ?? result.id,
            concept: 'functions',
            allowedOperations: ['+', '-', '*', '/', '^', '(', ')'],
            objective: 'Create a trajectory to reach the target platform',
            targetPoints: [{ x: 5, y: 7 }],
            xRange: { min: -2, max: 10, step: 0.25 },
          };
          this.terminalUI.setTutorialMode(this.pauseMenu.isTutorialMode());
          this.terminalUI.setPreviewOrigin(this.player.sprite.x + 20, this.player.sprite.y - 10);
          this.terminalUI.open(challenge);
          this.player.setEmotion(EmotionalState.Processing, 0);
        } else if (result.type === 'item') {
          // Handle item pickup
          const energy = result.data.restoreEnergy as number;
          if (energy) {
            this.player.restoreEnergy(energy);
          }
        } else {
          this.player.setEmotion(EmotionalState.Alert, 1500);
        }
        break;
      }
    }
  }

  /**
   * Set up event listeners for game events.
   */
  private setupEvents(): void {
    EventBus.on(GameEvents.SOLUTION_VALID, (data: unknown) => {
      const { result } = data as { challengeId: string; result: { trajectory: Array<{ x: number; y: number }> } };
      this.player.setEmotion(EmotionalState.Success, 3000);

      // Show trajectory in game world at the terminal location
      if (result.trajectory) {
        // Find the terminal that was used
        for (const interactive of this.level.interactives) {
          if (interactive.isPlayerNear && interactive.type === 'terminal') {
            this.trajectoryRenderer.showTrajectory(
              result.trajectory,
              interactive.sprite.x ?? this.player.sprite.x,
              interactive.sprite.y ?? this.player.sprite.y - 30,
              15
            );
            break;
          }
        }
      }
    });

    EventBus.on(GameEvents.SOLUTION_FAILED, () => {
      this.player.setEmotion(EmotionalState.Confused, 2000);
    });

    EventBus.on(GameEvents.TERMINAL_CLOSED, () => {
      this.player.setEmotion(EmotionalState.Normal);
    });
  }

  /**
   * Creates HUD elements.
   */
  private createHUD(): void {
    this.add.text(16, 16, 'PHY-P1 // Demo v1.0', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#00ff88',
    }).setScrollFactor(0).setDepth(100);

    this.add.text(16, 34, 'WASD/Arrows: Move | Space: Jump | E: Interact | 1-6: Emotions', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#666688',
    }).setScrollFactor(0).setDepth(100);

    this.energyBar = this.add.graphics();
    this.energyBar.setScrollFactor(0).setDepth(100);

    this.stateText = this.add.text(16, 70, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#aaaacc',
    }).setScrollFactor(0).setDepth(100);
  }

  /**
   * Updates HUD display.
   */
  private updateHUD(): void {
    this.energyBar.clear();
    const barX = 16;
    const barY = 52;
    const barWidth = 120;
    const barHeight = 10;

    this.energyBar.fillStyle(0x222233, 0.8);
    this.energyBar.fillRect(barX, barY, barWidth, barHeight);

    const energyPercent = this.player.getEnergyPercent();
    const energyColor = energyPercent > 0.5 ? 0x00ff88 : energyPercent > 0.25 ? 0xffaa00 : 0xff3333;
    this.energyBar.fillStyle(energyColor, 1);
    this.energyBar.fillRect(barX + 1, barY + 1, (barWidth - 2) * energyPercent, barHeight - 2);
    this.energyBar.lineStyle(1, 0x4a4a6a, 1);
    this.energyBar.strokeRect(barX, barY, barWidth, barHeight);

    this.stateText.setText(
      `State: ${this.player.movementState} | Emotion: ${this.player.emotionalState} | Energy: ${Math.round(this.player.energy)}`
    );
  }
}
