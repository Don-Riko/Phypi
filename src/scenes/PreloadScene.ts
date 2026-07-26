import Phaser from 'phaser';

/**
 * PreloadScene - Handles loading of all game assets before gameplay begins.
 * Displays a loading bar and transitions to GameScene when complete.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload(): void {
    const { width, height } = this.cameras.main;

    // Loading UI
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const progressBar = this.add.graphics();

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
    }).setOrigin(0.5);

    const percentText = this.add.text(width / 2, height / 2, '0%', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ff88',
    }).setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x00ff88, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
      percentText.setText(`${Math.round(value * 100)}%`);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
    });

    // Generate placeholder textures programmatically
    this.createPlaceholderTextures();
  }

  create(data?: { nextScene?: string }): void {
    const target = data?.nextScene ?? 'MagicHillScene';
    this.scene.start(target);
  }

  /**
   * Creates placeholder textures for development.
   * These will be replaced with actual pixel art assets later.
   */
  private createPlaceholderTextures(): void {
    // Player placeholder (cube robot - 32x32)
    const playerGraphics = this.make.graphics({ x: 0, y: 0 });
    playerGraphics.fillStyle(0x4a4a6a, 1);
    playerGraphics.fillRect(0, 0, 32, 32);
    // Screen face
    playerGraphics.fillStyle(0x000000, 1);
    playerGraphics.fillRect(4, 4, 24, 16);
    // Eyes (white - normal state)
    playerGraphics.fillStyle(0xffffff, 1);
    playerGraphics.fillRect(8, 8, 6, 6);
    playerGraphics.fillRect(18, 8, 6, 6);
    playerGraphics.generateTexture('player', 32, 32);
    playerGraphics.destroy();

    // Platform tile (32x32)
    const platformGraphics = this.make.graphics({ x: 0, y: 0 });
    platformGraphics.fillStyle(0x5a5a7a, 1);
    platformGraphics.fillRect(0, 0, 32, 32);
    platformGraphics.lineStyle(1, 0x7a7a9a, 1);
    platformGraphics.strokeRect(0, 0, 32, 32);
    // Top edge highlight
    platformGraphics.fillStyle(0x8a8aaa, 1);
    platformGraphics.fillRect(0, 0, 32, 4);
    platformGraphics.generateTexture('platform', 32, 32);
    platformGraphics.destroy();

    // Ground tile (32x32)
    const groundGraphics = this.make.graphics({ x: 0, y: 0 });
    groundGraphics.fillStyle(0x3a3a5a, 1);
    groundGraphics.fillRect(0, 0, 32, 32);
    groundGraphics.lineStyle(1, 0x4a4a6a, 0.5);
    groundGraphics.strokeRect(0, 0, 32, 32);
    groundGraphics.fillStyle(0x4a4a6a, 1);
    groundGraphics.fillRect(0, 0, 32, 4);
    groundGraphics.generateTexture('ground', 32, 32);
    groundGraphics.destroy();

    // Background tile (32x32)
    const bgGraphics = this.make.graphics({ x: 0, y: 0 });
    bgGraphics.fillStyle(0x1a1a2e, 1);
    bgGraphics.fillRect(0, 0, 32, 32);
    bgGraphics.generateTexture('background', 32, 32);
    bgGraphics.destroy();
  }
}
