import Phaser from 'phaser';
import { EventBus, GameEvents } from './EventBus';

/**
 * Scene transition configuration.
 */
export interface TransitionConfig {
  target: string;
  duration?: number;
  fadeColor?: number;
  data?: Record<string, unknown>;
}

/**
 * SceneManager - Controls scene transitions and cinematic sequences.
 *
 * Responsibilities:
 * - Manage transitions between gameplay scenes
 * - Handle fade in/out effects
 * - Coordinate cinematic playback
 * - Pass data between scenes
 *
 * Usage:
 * ```
 * SceneManager.init(this); // in scene create()
 * SceneManager.transitionTo({ target: 'MagicHillScene', duration: 500 });
 * ```
 */
class SceneManagerSystem {
  private currentScene: Phaser.Scene | null = null;
  private isTransitioning: boolean = false;

  /**
   * Initialize with current scene reference.
   */
  init(scene: Phaser.Scene): void {
    this.currentScene = scene;
  }

  /**
   * Get the current active scene.
   */
  getScene(): Phaser.Scene | null {
    return this.currentScene;
  }

  /**
   * Transition to another scene with fade effect.
   */
  transitionTo(config: TransitionConfig): void {
    if (!this.currentScene || this.isTransitioning) return;

    this.isTransitioning = true;
    const duration = config.duration ?? 500;
    const fadeColor = config.fadeColor ?? 0x000000;

    // Fade out
    this.currentScene.cameras.main.fadeOut(duration / 2, 
      (fadeColor >> 16) & 0xff,
      (fadeColor >> 8) & 0xff,
      fadeColor & 0xff
    );

    this.currentScene.cameras.main.once('camerafadeoutcomplete', () => {
      if (!this.currentScene) return;

      this.currentScene.scene.start(config.target, config.data);
      this.isTransitioning = false;
    });
  }

  /**
   * Fade in the current scene (call in scene create).
   */
  fadeIn(duration: number = 500): void {
    if (!this.currentScene) return;
    this.currentScene.cameras.main.fadeIn(duration);
  }

  /**
   * Start a cinematic sequence.
   * Disables player input during cinematic.
   */
  startCinematic(id: string, data?: Record<string, unknown>): void {
    EventBus.emit(GameEvents.CINEMATIC_STARTED, { id, ...data });
  }

  /**
   * End a cinematic sequence.
   * Re-enables player input.
   */
  endCinematic(id: string): void {
    EventBus.emit(GameEvents.CINEMATIC_ENDED, { id });
  }

  /**
   * Restart the current scene.
   */
  restartScene(data?: Record<string, unknown>): void {
    if (!this.currentScene) return;
    this.currentScene.scene.restart(data);
  }

  /**
   * Check if a transition is in progress.
   */
  getIsTransitioning(): boolean {
    return this.isTransitioning;
  }
}

/**
 * Global singleton SceneManager instance.
 */
export const SceneManager = new SceneManagerSystem();
