import Phaser from 'phaser';
import {
  PlatformConfig,
  ObstacleConfig,
  CheckpointConfig,
  TriggerZoneConfig,
  InteractiveObjectConfig,
  PlatformFactory,
  MovingPlatform,
  Obstacle,
  Checkpoint,
  TriggerZone,
  InteractiveObject,
} from '../entities/WorldObjects';

/**
 * Level data structure.
 * All level content is defined through this configuration.
 */
export interface LevelData {
  id: string;
  title: string;
  worldWidth: number;
  worldHeight: number;
  playerSpawn: { x: number; y: number };
  platforms: PlatformConfig[];
  obstacles?: ObstacleConfig[];
  checkpoints?: CheckpointConfig[];
  triggers?: TriggerZoneConfig[];
  interactives?: InteractiveObjectConfig[];
}

/**
 * Loaded level instance containing all created world objects.
 */
export interface LoadedLevel {
  id: string;
  staticPlatforms: Phaser.Physics.Arcade.StaticGroup;
  movingPlatforms: MovingPlatform[];
  obstacles: Obstacle[];
  checkpoints: Checkpoint[];
  triggers: TriggerZone[];
  interactives: InteractiveObject[];
}

/**
 * LevelLoader - Constructs level worlds from LevelData configuration.
 * Centralizes level creation logic and ensures consistent object setup.
 *
 * Usage:
 * ```
 * const loader = new LevelLoader(scene);
 * const level = loader.load(levelData);
 * ```
 */
export class LevelLoader {
  private scene: Phaser.Scene;
  private platformFactory: PlatformFactory;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.platformFactory = new PlatformFactory(scene);
  }

  /**
   * Load a complete level from data configuration.
   */
  load(data: LevelData): LoadedLevel {
    // Set world bounds
    this.scene.physics.world.setBounds(0, 0, data.worldWidth, data.worldHeight);

    // Create platforms
    const staticPlatforms = this.platformFactory.createStaticPlatforms(data.platforms);
    const movingPlatforms = this.platformFactory.createMovingPlatforms(data.platforms);

    // Create obstacles
    const obstacles = (data.obstacles ?? []).map(
      config => new Obstacle(this.scene, config)
    );

    // Create checkpoints
    const checkpoints = (data.checkpoints ?? []).map(
      config => new Checkpoint(this.scene, config)
    );

    // Create trigger zones
    const triggers = (data.triggers ?? []).map(
      config => new TriggerZone(this.scene, config, false)
    );

    // Create interactive objects
    const interactives = (data.interactives ?? []).map(
      config => new InteractiveObject(this.scene, config)
    );

    return {
      id: data.id,
      staticPlatforms,
      movingPlatforms,
      obstacles,
      checkpoints,
      triggers,
      interactives,
    };
  }

  /**
   * Destroy all level objects. Call when transitioning levels.
   */
  unload(level: LoadedLevel): void {
    level.staticPlatforms.clear(true, true);
    level.movingPlatforms.forEach(p => p.sprite.destroy());
    level.obstacles.forEach(o => o.destroy());
    level.checkpoints.forEach(c => c.destroy());
    level.triggers.forEach(t => t.destroy());
    level.interactives.forEach(i => i.destroy());
  }
}
