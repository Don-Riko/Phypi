import Phaser from 'phaser';

/**
 * PreloadScene - Asset loading gate.
 *
 * Strategy: Always go through this scene.
 * - First visit: loads assets in preload(), transitions in create()
 * - Subsequent visits: detects assets exist, transitions immediately in create()
 *
 * The key insight: we ALWAYS let Phaser reach create().
 * We only conditionally add things to the loader in preload().
 */
export class PreloadScene extends Phaser.Scene {
  private nextScene: string = 'MagicHillScene';
  private passData: Record<string, unknown> = {};
  private needsLoading: boolean = false;

  constructor() {
    super({ key: 'PreloadScene' });
  }

  init(data?: Record<string, unknown>): void {
    this.nextScene = (data?.nextScene as string) ?? 'MagicHillScene';
    // Pass through all data except our own routing keys
    this.passData = { ...data };
    delete this.passData.nextScene;

    this.needsLoading = !this.textures.exists('platform');
  }

  preload(): void {
    if (!this.needsLoading) return;

    const { width, height } = this.cameras.main;

    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const progressBar = this.add.graphics();

    this.add.text(width / 2, height / 2 - 50, 'Loading assets...', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffffff',
    }).setOrigin(0.5);

    const percentText = this.add.text(width / 2, height / 2, '0%', {
      fontFamily: 'monospace', fontSize: '14px', color: '#00ff88',
    }).setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x00ff88, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
      percentText.setText(`${Math.round(value * 100)}%`);
    });

    // Base URL para assets (funciona en dev y en GitHub Pages)
    const base = import.meta.env.BASE_URL;

    // Player
    this.load.spritesheet('phyp1_idle', `${base}assets/sprites/player/phyp1_idle.png`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('phyp1_walk', `${base}assets/sprites/player/phyp1_walk.png`, { frameWidth: 32, frameHeight: 32 });
    this.load.image('phyp1_jump', `${base}assets/sprites/player/phyp1_jump.png`);
    this.load.image('phyp1_normal', `${base}assets/sprites/player/phyp1_normal.png`);
    this.load.image('phyp1_alert', `${base}assets/sprites/player/phyp1_alert.png`);
    this.load.image('phyp1_danger', `${base}assets/sprites/player/phyp1_danger.png`);
    this.load.image('phyp1_confused', `${base}assets/sprites/player/phyp1_confused.png`);
    this.load.image('phyp1_success', `${base}assets/sprites/player/phyp1_success.png`);
    this.load.image('phyp1_processing', `${base}assets/sprites/player/phyp1_processing.png`);

    // World
    this.load.image('platform', `${base}assets/sprites/world/platform.png`);
    this.load.image('ground', `${base}assets/sprites/world/ground.png`);
    this.load.image('magic_platform', `${base}assets/sprites/world/magic_platform.png`);
    this.load.image('spike', `${base}assets/sprites/world/spike.png`);

    // Objects
    this.load.image('terminal', `${base}assets/sprites/objects/terminal.png`);
    this.load.image('energy_orb', `${base}assets/sprites/objects/energy_orb.png`);
    this.load.image('magic_hat', `${base}assets/sprites/objects/magic_hat.png`);
    this.load.image('checkpoint', `${base}assets/sprites/objects/checkpoint.png`);
    this.load.image('checkpoint_active', `${base}assets/sprites/objects/checkpoint_active.png`);

    // UI
    this.load.image('star_filled', `${base}assets/sprites/ui/star_filled.png`);
    this.load.image('star_empty', `${base}assets/sprites/ui/star_empty.png`);
    this.load.image('energy_icon', `${base}assets/sprites/ui/energy_icon.png`);
  }

  create(): void {
    // Ensure animations exist
    if (!this.anims.exists('player_idle')) {
      this.anims.create({ key: 'player_idle', frames: this.anims.generateFrameNumbers('phyp1_idle', { start: 0, end: 3 }), frameRate: 4, repeat: -1 });
      this.anims.create({ key: 'player_walk', frames: this.anims.generateFrameNumbers('phyp1_walk', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
      this.anims.create({ key: 'player_jump', frames: [{ key: 'phyp1_jump', frame: 0 }], frameRate: 1, repeat: 0 });
    }

    this.scene.start(this.nextScene, this.passData);
  }
}
