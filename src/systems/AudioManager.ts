import Phaser from 'phaser';
import { SaveManager } from './SaveManager';

/**
 * Sound categories for volume control.
 */
export enum SoundCategory {
  Music = 'music',
  SFX = 'sfx',
  UI = 'ui',
}

/**
 * AudioManager - Manages all game audio: music, sound effects, and UI sounds.
 *
 * Responsibilities:
 * - Play/stop background music with crossfade
 * - Play one-shot sound effects
 * - Volume control per category
 * - Respects user settings from SaveManager
 *
 * Note: In Phase 4, this is the framework. Actual audio assets
 * will be loaded in later phases.
 */
class AudioManagerSystem {
  private scene: Phaser.Scene | null = null;
  private currentMusic: Phaser.Sound.BaseSound | null = null;
  private currentMusicKey: string | null = null;

  private musicVolume: number;
  private sfxVolume: number;
  private isMuted: boolean = false;

  constructor() {
    const settings = SaveManager.getData().settings;
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
  }

  /**
   * Initialize with a Phaser scene reference.
   * Must be called when a scene starts.
   */
  init(scene: Phaser.Scene): void {
    this.scene = scene;
  }

  /**
   * Play background music. Stops current music if different.
   */
  playMusic(key: string, config?: Phaser.Types.Sound.SoundConfig): void {
    if (!this.scene) return;
    if (this.currentMusicKey === key) return; // Already playing

    this.stopMusic();

    if (this.scene.sound.get(key) || this.scene.cache.audio.has(key)) {
      this.currentMusic = this.scene.sound.add(key, {
        loop: true,
        volume: this.isMuted ? 0 : this.musicVolume,
        ...config,
      });
      this.currentMusic.play();
      this.currentMusicKey = key;
    }
  }

  /**
   * Stop current background music.
   */
  stopMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.stop();
      this.currentMusic.destroy();
      this.currentMusic = null;
      this.currentMusicKey = null;
    }
  }

  /**
   * Play a one-shot sound effect.
   */
  playSFX(key: string, config?: Phaser.Types.Sound.SoundConfig): void {
    if (!this.scene || this.isMuted) return;

    if (this.scene.cache.audio.has(key)) {
      this.scene.sound.play(key, {
        volume: this.sfxVolume,
        ...config,
      });
    }
  }

  /**
   * Set music volume (0-1).
   */
  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.currentMusic && 'setVolume' in this.currentMusic) {
      (this.currentMusic as Phaser.Sound.WebAudioSound).setVolume(
        this.isMuted ? 0 : this.musicVolume
      );
    }
    SaveManager.updateSettings({ musicVolume: this.musicVolume });
  }

  /**
   * Set SFX volume (0-1).
   */
  setSFXVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    SaveManager.updateSettings({ sfxVolume: this.sfxVolume });
  }

  /**
   * Toggle mute state.
   */
  toggleMute(): boolean {
    this.isMuted = !this.isMuted;

    if (this.currentMusic && 'setVolume' in this.currentMusic) {
      (this.currentMusic as Phaser.Sound.WebAudioSound).setVolume(
        this.isMuted ? 0 : this.musicVolume
      );
    }

    return this.isMuted;
  }

  /**
   * Get current mute state.
   */
  getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Get current volume levels.
   */
  getVolumes(): { music: number; sfx: number } {
    return { music: this.musicVolume, sfx: this.sfxVolume };
  }
}

/**
 * Global singleton AudioManager instance.
 */
export const AudioManager = new AudioManagerSystem();
