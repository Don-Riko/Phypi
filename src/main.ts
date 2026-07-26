import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { GameScene } from './scenes/GameScene';
import { MagicHillScene } from './scenes/MagicHillScene';

/**
 * Phy-P1 Demo v1.0
 * Main game configuration and entry point.
 *
 * Scene flow: BootScene -> PreloadScene -> MagicHillScene (main level)
 *             GameScene kept as test sandbox
 */
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#0a0a2e',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 800 },
      debug: false,
    },
  },
  scene: [BootScene, PreloadScene, GameScene, MagicHillScene],
  pixelArt: true,
  roundPixels: true,
};

new Phaser.Game(config);
