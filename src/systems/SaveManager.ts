import { EventBus, GameEvents } from './EventBus';

/**
 * Save data structure for Phy-P1 Demo.
 * Persisted to browser LocalStorage.
 */
export interface SaveData {
  version: number;
  completedLevels: string[];
  stars: Record<string, number>;
  tokens: number;
  checkpoints: Record<string, string>; // levelId -> checkpointId
  checkpointState: CheckpointSaveState | null; // Full state at last checkpoint
  settings: GameSettings;
  stats: GameStats;
  lastSaved: number; // timestamp
}

/**
 * Full game state snapshot taken at a checkpoint.
 * Used to restore the exact moment when the player reached the checkpoint.
 */
export interface CheckpointSaveState {
  levelId: string;
  checkpointId: string;
  playerX: number;
  playerY: number;
  hp: number;
  energy: number;
  challengesSolved: number;
  timestamp: number;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  showDebug: boolean;
  tutorialMode: boolean;
}

export interface GameStats {
  totalAttempts: number;
  totalTime: number; // seconds
  challengesSolved: number;
}

const STORAGE_KEY = 'phy-p1-save';
const SAVE_VERSION = 1;

/**
 * Default save data for new players.
 */
function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    completedLevels: [],
    stars: {},
    tokens: 0,
    checkpoints: {},
    checkpointState: null,
    settings: {
      musicVolume: 0.7,
      sfxVolume: 0.8,
      showDebug: false,
      tutorialMode: false,
    },
    stats: {
      totalAttempts: 0,
      totalTime: 0,
      challengesSolved: 0,
    },
    lastSaved: Date.now(),
  };
}

/**
 * SaveManager - Handles game progress persistence using browser LocalStorage.
 *
 * Responsibilities:
 * - Save/load game progress
 * - Manage checkpoints per level
 * - Track stars and tokens
 * - Store user settings
 * - Version migration support
 *
 * Future: migrate to AWS DynamoDB backend.
 */
class SaveManagerSystem {
  private data: SaveData;
  private autoSaveInterval: number | null = null;

  constructor() {
    this.data = this.load();
  }

  /**
   * Get current save data (read-only reference).
   */
  getData(): Readonly<SaveData> {
    return this.data;
  }

  /**
   * Save current state to LocalStorage.
   */
  save(): void {
    this.data.lastSaved = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      EventBus.emit(GameEvents.PROGRESS_SAVED, { timestamp: this.data.lastSaved });
    } catch (error) {
      console.warn('[SaveManager] Failed to save:', error);
    }
  }

  /**
   * Load save data from LocalStorage.
   */
  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();

      const parsed = JSON.parse(raw) as SaveData;

      // Version migration
      if (parsed.version < SAVE_VERSION) {
        return this.migrate(parsed);
      }

      return parsed;
    } catch {
      console.warn('[SaveManager] Corrupted save data, resetting.');
      return createDefaultSave();
    }
  }

  /**
   * Mark a level as completed with star rating.
   */
  completeLevel(levelId: string, stars: number): void {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }

    // Only update stars if new score is higher
    const currentStars = this.data.stars[levelId] ?? 0;
    if (stars > currentStars) {
      this.data.stars[levelId] = stars;
    }

    this.data.stats.challengesSolved++;
    this.save();
  }

  /**
   * Save checkpoint for a level.
   */
  setCheckpoint(levelId: string, checkpointId: string): void {
    this.data.checkpoints[levelId] = checkpointId;
    this.save();
  }

  /**
   * Save full game state at a checkpoint.
   */
  saveCheckpointState(state: CheckpointSaveState): void {
    this.data.checkpointState = state;
    this.save();
  }

  /**
   * Get the saved checkpoint state (or null if none).
   */
  getCheckpointState(): CheckpointSaveState | null {
    return this.data.checkpointState;
  }

  /**
   * Clear checkpoint state (e.g. when level is completed).
   */
  clearCheckpointState(): void {
    this.data.checkpointState = null;
    this.save();
  }

  /**
   * Check if there's a saved game to continue.
   */
  hasContinue(): boolean {
    return this.data.checkpointState !== null;
  }

  /**
   * Get last checkpoint for a level (or null if none).
   */
  getCheckpoint(levelId: string): string | null {
    return this.data.checkpoints[levelId] ?? null;
  }

  /**
   * Add tokens.
   */
  addTokens(amount: number): void {
    this.data.tokens += amount;
    EventBus.emit(GameEvents.TOKEN_COLLECTED, { total: this.data.tokens, added: amount });
    this.save();
  }

  /**
   * Check if a level is completed.
   */
  isLevelCompleted(levelId: string): boolean {
    return this.data.completedLevels.includes(levelId);
  }

  /**
   * Get stars for a level (0 if not played).
   */
  getLevelStars(levelId: string): number {
    return this.data.stars[levelId] ?? 0;
  }

  /**
   * Update settings.
   */
  updateSettings(settings: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...settings };
    this.save();
  }

  /**
   * Record a play attempt.
   */
  recordAttempt(): void {
    this.data.stats.totalAttempts++;
  }

  /**
   * Add play time (call periodically).
   */
  addPlayTime(seconds: number): void {
    this.data.stats.totalTime += seconds;
  }

  /**
   * Start auto-save at interval (ms).
   */
  startAutoSave(intervalMs: number = 30000): void {
    this.stopAutoSave();
    this.autoSaveInterval = window.setInterval(() => this.save(), intervalMs);
  }

  /**
   * Stop auto-save.
   */
  stopAutoSave(): void {
    if (this.autoSaveInterval !== null) {
      window.clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }
  }

  /**
   * Reset all save data (for testing or player choice).
   */
  reset(): void {
    this.data = createDefaultSave();
    this.save();
  }

  /**
   * Migrate old save data to current version.
   */
  private migrate(oldData: SaveData): SaveData {
    // Future migration logic goes here
    const newData = createDefaultSave();
    // Preserve what we can
    newData.completedLevels = oldData.completedLevels ?? [];
    newData.stars = oldData.stars ?? {};
    newData.tokens = oldData.tokens ?? 0;
    return newData;
  }
}

/**
 * Global singleton SaveManager instance.
 */
export const SaveManager = new SaveManagerSystem();
