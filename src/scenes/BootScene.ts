import Phaser from 'phaser';
import { SaveManager } from '../systems/SaveManager';

/**
 * BootScene - Title screen with level selection and continue option.
 * Shows "Continue" only when a checkpoint has been activated.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Title
    this.add.text(width / 2, height / 2 - 120, 'PHY-P1', {
      fontFamily: 'monospace',
      fontSize: '56px',
      color: '#00ff88',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height / 2 - 68, 'Dream Protocol', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#8844ff',
    }).setOrigin(0.5);

    // Version
    this.add.text(width / 2, height / 2 - 42, 'Demo v1.0', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#666688',
    }).setOrigin(0.5);

    // ── Menu Options ──
    let menuY = height / 2 + 10;

    // Continue option (only if checkpoint exists)
    const checkpointState = SaveManager.getCheckpointState();
    if (checkpointState) {
      const levelName = checkpointState.levelId === 'magic_hill' ? 'The Wizard Hill' : checkpointState.levelId;

      const continueText = this.add.text(width / 2, menuY, `[ C ] Continue: ${levelName}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#00ff88',
      }).setOrigin(0.5).setInteractive();

      // Pulsing effect to draw attention
      this.tweens.add({
        targets: continueText,
        alpha: { from: 1, to: 0.6 },
        duration: 1000,
        yoyo: true,
        repeat: -1,
      });

      continueText.on('pointerover', () => continueText.setColor('#66ffaa'));
      continueText.on('pointerout', () => continueText.setColor('#00ff88'));
      continueText.on('pointerdown', () => this.continueGame());

      this.input.keyboard?.on('keydown-C', () => this.continueGame());

      menuY += 30;
    }

    // New Game
    const newGameText = this.add.text(width / 2, menuY, '[ 1 ] New Game: The Wizard Hill', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#ffffff',
    }).setOrigin(0.5).setInteractive();

    menuY += 28;

    // Sandbox
    const sandboxText = this.add.text(width / 2, menuY, '[ 2 ] Sandbox (Test Level)', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#888899',
    }).setOrigin(0.5).setInteractive();

    // Hover effects
    newGameText.on('pointerover', () => newGameText.setColor('#00ff88'));
    newGameText.on('pointerout', () => newGameText.setColor('#ffffff'));
    sandboxText.on('pointerover', () => sandboxText.setColor('#00ff88'));
    sandboxText.on('pointerout', () => sandboxText.setColor('#888899'));

    // Click handlers
    newGameText.on('pointerdown', () => this.startNewGame());
    sandboxText.on('pointerdown', () => this.startLevel('GameScene'));

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown-ONE', () => this.startNewGame());
    this.input.keyboard?.on('keydown-TWO', () => this.startLevel('GameScene'));

    // Robot placeholder
    const robot = this.add.graphics();
    robot.fillStyle(0x4a4a6a, 1);
    robot.fillRect(width / 2 - 16, height / 2 + 130, 32, 32);
    robot.fillStyle(0x000000, 1);
    robot.fillRect(width / 2 - 12, height / 2 + 134, 24, 16);
    robot.fillStyle(0xffffff, 1);
    robot.fillRect(width / 2 - 7, height / 2 + 139, 5, 5);
    robot.fillRect(width / 2 + 2, height / 2 + 139, 5, 5);

    // Footer
    this.add.text(width / 2, height - 30, 'Mathematics becomes a superpower', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#444466',
    }).setOrigin(0.5);
  }

  /**
   * Continue from saved checkpoint.
   */
  private continueGame(): void {
    this.goToScene('MagicHillScene', { continueFromCheckpoint: true });
  }

  /**
   * Start a fresh new game (clears checkpoint state).
   */
  private startNewGame(): void {
    SaveManager.clearCheckpointState();
    this.goToScene('MagicHillScene');
  }

  private startLevel(sceneKey: string): void {
    this.goToScene(sceneKey);
  }

  /**
   * Navigate to a scene. If assets are already loaded, skip PreloadScene.
   */
  private goToScene(sceneKey: string, data?: Record<string, unknown>): void {
    if (this.textures.exists('platform')) {
      // Assets already cached — go directly
      this.scene.start(sceneKey, data);
    } else {
      // First time — load assets via PreloadScene
      this.scene.start('PreloadScene', { nextScene: sceneKey, ...data });
    }
  }
}
