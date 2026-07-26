import Phaser from 'phaser';

/**
 * BootScene - Initial boot screen with game title.
 * Shows the title briefly, then transitions to PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Title
    this.add.text(width / 2, height / 2 - 40, 'PHY-P1', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#00ff88',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height / 2 + 10, 'Dream Protocol', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#aaaacc',
    }).setOrigin(0.5);

    // Transition after brief delay
    this.time.delayedCall(1500, () => {
      this.scene.start('PreloadScene');
    });
  }
}
