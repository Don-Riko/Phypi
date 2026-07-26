import Phaser from 'phaser';

/**
 * PreloadScene - Handles loading of all game assets before gameplay begins.
 * Loads real pixel art PNG sprites from assets/sprites/.
 *
 * Handles re-entry gracefully: if assets are already cached,
 * skips loading and transitions immediately.
 */
export class PreloadScene extends Phaser.Scene {
  private nextScene: string = 'MagicHillScene';

  constructor() {
    super({ key: 'PreloadScene' });
  }

  init(data?: { nextScene?: string }): void {
    this.nextScene = data?.nextScene ?? 'MagicHillScene';
  }

  preload(): void {
    // If assets are already loaded (re-entry), skip loading entirely
    if (this.textures.exists('phyp1_idle')) {
      return;
    }

    const { width, height } = this.cameras.main;

    // Loading UI
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const progressBar = this.add.graphics();

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading assets...', {
      fontFamily: 'monospace',
      fontSize: '14px',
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

    // === Load Player Sprites ===
    this.load.spritesheet('phyp1_idle', '/assets/sprites/player/phyp1_idle.png', {
      frameWidth: 32, frameHeight: 32,
    });
    this.load.spritesheet('phyp1_walk', '/assets/sprites/player/phyp1_walk.png', {
      frameWidth: 32, frameHeight: 32,
    });
    this.load.image('phyp1_jump', '/assets/sprites/player/phyp1_jump.png');
    this.load.image('phyp1_normal', '/assets/sprites/player/phyp1_normal.png');
    this.load.image('phyp1_alert', '/assets/sprites/player/phyp1_alert.png');
    this.load.image('phyp1_danger', '/assets/sprites/player/phyp1_danger.png');
    this.load.image('phyp1_confused', '/assets/sprites/player/phyp1_confused.png');
    this.load.image('phyp1_success', '/assets/sprites/player/phyp1_success.png');
    this.load.image('phyp1_processing', '/assets/sprites/player/phyp1_processing.png');

    // === Load World Tiles ===
    this.load.image('platform', '/assets/sprites/world/platform.png');
    this.load.image('ground', '/assets/sprites/world/ground.png');
    this.load.image('magic_platform', '/assets/sprites/world/magic_platform.png');
    this.load.image('spike', '/assets/sprites/world/spike.png');

    // === Load Objects ===
    this.load.image('terminal', '/assets/sprites/objects/terminal.png');
    this.load.image('energy_orb', '/assets/sprites/objects/energy_orb.png');
    this.load.image('magic_hat', '/assets/sprites/objects/magic_hat.png');
    this.load.image('checkpoint', '/assets/sprites/objects/checkpoint.png');
    this.load.image('checkpoint_active', '/assets/sprites/objects/checkpoint_active.png');

    // === Load UI Sprites ===
    this.load.image('star_filled', '/assets/sprites/ui/star_filled.png');
    this.load.image('star_empty', '/assets/sprites/ui/star_empty.png');
    this.load.image('energy_icon', '/assets/sprites/ui/energy_icon.png');
  }

  create(): void {
    this.createAnimations();
    this.scene.start(this.nextScene);
  }

  /**
   * Define player animations (safe to call multiple times).
   */
  private createAnimations(): void {
    // Only create if they don't exist yet (animations are global)
    if (this.anims.exists('player_idle')) return;

    this.anims.create({
      key: 'player_idle',
      frames: this.anims.generateFrameNumbers('phyp1_idle', { start: 0, end: 3 }),
      frameRate: 4,
      repeat: -1,
    });

    this.anims.create({
      key: 'player_walk',
      frames: this.anims.generateFrameNumbers('phyp1_walk', { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1,
    });

    this.anims.create({
      key: 'player_jump',
      frames: [{ key: 'phyp1_jump', frame: 0 }],
      frameRate: 1,
      repeat: 0,
    });
  }
}
