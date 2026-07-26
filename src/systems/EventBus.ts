/**
 * EventBus - Global event system for decoupled communication between game systems.
 *
 * Allows any system to emit and listen for events without direct references.
 * This is the backbone of inter-system communication in Phy-P1.
 *
 * Usage:
 * ```
 * EventBus.on('challenge_completed', (data) => { ... });
 * EventBus.emit('challenge_completed', { levelId: 'magic_hill', stars: 3 });
 * ```
 */

type EventCallback = (...args: unknown[]) => void;

interface EventEntry {
  callback: EventCallback;
  context?: unknown;
  once: boolean;
}

class EventBusSystem {
  private listeners: Map<string, EventEntry[]> = new Map();

  /**
   * Subscribe to an event.
   */
  on(event: string, callback: EventCallback, context?: unknown): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push({ callback, context, once: false });
    return this;
  }

  /**
   * Subscribe to an event (fires only once, then auto-removes).
   */
  once(event: string, callback: EventCallback, context?: unknown): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push({ callback, context, once: true });
    return this;
  }

  /**
   * Unsubscribe from an event.
   */
  off(event: string, callback?: EventCallback, context?: unknown): this {
    if (!callback) {
      // Remove all listeners for this event
      this.listeners.delete(event);
      return this;
    }

    const entries = this.listeners.get(event);
    if (!entries) return this;

    this.listeners.set(
      event,
      entries.filter(entry =>
        !(entry.callback === callback && (context === undefined || entry.context === context))
      )
    );
    return this;
  }

  /**
   * Emit an event with optional data.
   */
  emit(event: string, ...args: unknown[]): this {
    const entries = this.listeners.get(event);
    if (!entries || entries.length === 0) return this;

    // Copy array to avoid issues with once-removals during iteration
    const toCall = [...entries];
    const remaining: EventEntry[] = [];

    for (const entry of toCall) {
      if (entry.context) {
        entry.callback.call(entry.context, ...args);
      } else {
        entry.callback(...args);
      }

      if (!entry.once) {
        remaining.push(entry);
      }
    }

    this.listeners.set(event, remaining);
    return this;
  }

  /**
   * Check if an event has any listeners.
   */
  hasListeners(event: string): boolean {
    const entries = this.listeners.get(event);
    return entries !== undefined && entries.length > 0;
  }

  /**
   * Remove all listeners for all events.
   */
  clear(): void {
    this.listeners.clear();
  }

  /**
   * Get count of listeners for an event (useful for debugging).
   */
  listenerCount(event: string): number {
    return this.listeners.get(event)?.length ?? 0;
  }
}

/**
 * Global singleton EventBus instance.
 * All systems share this single event bus.
 */
export const EventBus = new EventBusSystem();

/**
 * Standard game events for type safety and documentation.
 */
export const GameEvents = {
  // Level events
  LEVEL_STARTED: 'level_started',
  LEVEL_COMPLETED: 'level_completed',
  LEVEL_FAILED: 'level_failed',

  // Challenge events
  CHALLENGE_FOUND: 'challenge_found',
  TERMINAL_OPENED: 'terminal_opened',
  TERMINAL_CLOSED: 'terminal_closed',
  SOLUTION_SUBMITTED: 'solution_submitted',
  SOLUTION_VALID: 'solution_valid',
  SOLUTION_FAILED: 'solution_failed',

  // Player events
  PLAYER_DAMAGED: 'player_damaged',
  PLAYER_ENERGY_LOW: 'player_energy_low',
  PLAYER_ENERGY_RESTORED: 'player_energy_restored',
  CHECKPOINT_REACHED: 'checkpoint_reached',

  // Progress events
  STARS_AWARDED: 'stars_awarded',
  TOKEN_COLLECTED: 'token_collected',
  PROGRESS_SAVED: 'progress_saved',

  // Cinematic events
  CINEMATIC_STARTED: 'cinematic_started',
  CINEMATIC_ENDED: 'cinematic_ended',

  // UI events
  UI_NOTIFICATION: 'ui_notification',
} as const;
