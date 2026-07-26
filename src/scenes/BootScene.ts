import Phaser from 'phaser';

/**
 * BootScene - Title screen with game info and level selection.
 * Transitions to PreloadScene which loads assets, then to gameplay.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Title
    this.add.text(width / 2, height / 2 - 100, 'PHY-P1', {
      fontFamily: 'monospace',
      fontSize: '56px',
      color: '#00ff88',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height / 2 - 50, 'Dream Protocol', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#8844ff',
    }).setOrigin(0.5);

    // Version
    this.add.text(width / 2, height / 2 - 20, 'Demo v1.0', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#666688',
    }).setOrigin(0.5);

    // Menu options
    const playText = this.add.text(width / 2, height / 2 + 40, '[ 1 ] The Wizard Hill', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5).setInteractive();

    const sandboxText = this.add.text(width / 2, height / 2 + 70, '[ 2 ] Sandbox (Test Level)', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#888899',
    }).setOrigin(0.5).setInteractive();

    // Hover effects
    playText.on('pointerover', () => playText.setColor('#00ff88'));
    playText.on('pointerout', () => playText.setColor('#ffffff'));
    sandboxText.on('pointerover', () => sandboxText.setColor('#00ff88'));
    sandboxText.on('pointerout', () => sandboxText.setColor('#888899'));

    // Click handlers
    playText.on('pointerdown', () => this.startLevel('MagicHillScene'));
    sandboxText.on('pointerdown', () => this.startLevel('GameScene'));

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown-ONE', () => this.startLevel('MagicHillScene'));
    this.input.keyboard?.on('keydown-TWO', () => this.startLevel('GameScene'));

    // Robot placeholder
    const robot = this.add.graphics();
    robot.fillStyle(0x4a4a6a, 1);
    robot.fillRect(width / 2 - 16, height / 2 + 120, 32, 32);
    robot.fillStyle(0x000000, 1);
    robot.fillRect(width / 2 - 12, height / 2 + 124, 24, 16);
    robot.fillStyle(0xffffff, 1);
    robot.fillRect(width / 2 - 7, height / 2 + 129, 5, 5);
    robot.fillRect(width / 2 + 2, height / 2 + 129, 5, 5);

    // Footer
    this.add.text(width / 2, height - 30, 'Mathematics becomes a superpower', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#444466',
    }).setOrigin(0.5);
  }

  private startLevel(sceneKey: string): void {
    this.scene.start('PreloadScene', { nextScene: sceneKey });
  }
}
