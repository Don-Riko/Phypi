import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';

/**
 * Phy-P1 Demo v1.0
 * Main game configuration and entry point.
 */
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#2d2d44',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 800 },
      debug: false,
    },
  },
  scene: [BootScene],
  pixelArt: true,
  roundPixels: true,
};

new Phaser.Game(config);
