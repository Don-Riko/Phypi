import Phaser from 'phaser';

/**
 * BootScene - Initial scene that loads core assets and transitions to the game.
 * This is the first scene executed when the game starts.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Display loading indicator
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Initializing Phy-P1...', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
    });
    loadingText.setOrigin(0.5, 0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x00ff88, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });
  }

  create(): void {
    // Display placeholder screen until gameplay scenes are built
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Title
    this.add.text(width / 2, height / 2 - 80, 'PHY-P1', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#00ff88',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height / 2 - 30, 'Dream Protocol', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#aaaacc',
    }).setOrigin(0.5);

    // Status
    this.add.text(width / 2, height / 2 + 40, 'System Online', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#66ff66',
    }).setOrigin(0.5);

    // Version
    this.add.text(width / 2, height / 2 + 80, 'Demo v1.0 — Phase 0 Complete', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#888899',
    }).setOrigin(0.5);

    // Simple robot placeholder
    const robot = this.add.graphics();
    robot.fillStyle(0x333344, 1);
    robot.fillRect(width / 2 - 20, height / 2 + 120, 40, 40);
    robot.fillStyle(0x000000, 1);
    robot.fillRect(width / 2 - 16, height / 2 + 124, 32, 24);
    // Eyes
    robot.fillStyle(0xffffff, 1);
    robot.fillRect(width / 2 - 10, height / 2 + 130, 6, 6);
    robot.fillRect(width / 2 + 4, height / 2 + 130, 6, 6);
  }
}
