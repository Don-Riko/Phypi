import { LevelData } from '../../systems/LevelLoader';

/**
 * Magic Hill - First playable scenario.
 *
 * Educational theme: Functions and graphs.
 * Narrative: Phy-P1 receives a mysterious transmission and must reach
 * the magic hat at the top of an impossible mountain.
 *
 * Challenges:
 * 1. Linear trajectory (y = x + b) - reach first floating platform
 * 2. Quadratic trajectory (y = -ax² + b) - arc over obstacle
 * 3. Combined function - reach the summit
 */
export const MAGIC_HILL_LEVEL: LevelData = {
  id: 'magic_hill',
  title: 'The Wizard Hill',
  worldWidth: 3200,
  worldHeight: 1000,
  playerSpawn: { x: 80, y: 880 },

  platforms: [
    // === Ground floor (start area) ===
    { x: 0, y: 960, width: 20, type: 'static' },

    // === First section: introduction platforms ===
    { x: 200, y: 880, width: 4, type: 'static' },
    { x: 360, y: 810, width: 3, type: 'static' },
    { x: 500, y: 740, width: 4, type: 'static' },

    // === Challenge 1 area: gap with terminal ===
    { x: 650, y: 700, width: 5, type: 'static' },
    // Target platform (reached by linear function)
    { x: 900, y: 620, width: 4, type: 'static' },

    // === Section 2: ascent after challenge 1 ===
    { x: 1050, y: 560, width: 3, type: 'static' },
    { x: 1180, y: 490, width: 3, type: 'static' },

    // === Challenge 2 area: obstacle to arc over ===
    { x: 1300, y: 450, width: 5, type: 'static' },
    // Target platform (reached by quadratic arc)
    { x: 1600, y: 380, width: 4, type: 'static' },

    // === Section 3: higher climb ===
    { x: 1750, y: 340, width: 3, type: 'static' },
    { x: 1900, y: 290, width: 2, type: 'static' },
    { x: 2020, y: 250, width: 3, type: 'static' },

    // Moving platform section
    { x: 2200, y: 220, width: 2, type: 'moving', moveAxis: 'y', moveRange: 60, moveSpeed: 25 },

    // === Challenge 3 area: final ascent ===
    { x: 2350, y: 200, width: 5, type: 'static' },
    // Target: summit platform
    { x: 2650, y: 120, width: 4, type: 'static' },

    // === Summit: Magic Hat location ===
    { x: 2800, y: 80, width: 6, type: 'static' },

    // === Additional platforms for exploration ===
    { x: 750, y: 880, width: 3, type: 'static' },
    { x: 1450, y: 600, width: 2, type: 'moving', moveAxis: 'x', moveRange: 50, moveSpeed: 30 },
  ],

  obstacles: [
    // Spikes in the gap before challenge 1
    { x: 800, y: 945, width: 96, height: 16, type: 'spike', damage: 15 },

    // Energy drain zone between challenge 2 platforms
    { x: 1475, y: 400, width: 64, height: 80, type: 'energy_drain', damage: 8 },

    // Spikes guarding the summit approach
    { x: 2550, y: 185, width: 64, height: 16, type: 'spike', damage: 20 },
  ],

  checkpoints: [
    { x: 660, y: 670, id: 'cp_challenge_1' },
    { x: 1310, y: 420, id: 'cp_challenge_2' },
    { x: 2360, y: 170, id: 'cp_challenge_3' },
    { x: 2830, y: 50, id: 'cp_summit' },
  ],

  triggers: [
    // Introduction trigger
    {
      x: 200, y: 860, width: 64, height: 128,
      id: 'trigger_intro',
      eventName: 'level_intro',
      once: true,
      data: { message: 'A mysterious transmission echoes...\n"Find... bright object... top of mountain..."' },
    },
    // Challenge 1 hint
    {
      x: 620, y: 680, width: 48, height: 64,
      id: 'trigger_hint_1',
      eventName: 'challenge_hint',
      once: true,
      data: { message: 'The path ahead is broken. Perhaps a straight line could bridge the gap...' },
    },
    // Challenge 2 hint
    {
      x: 1270, y: 430, width: 48, height: 64,
      id: 'trigger_hint_2',
      eventName: 'challenge_hint',
      once: true,
      data: { message: 'An obstacle blocks the direct path. An arc might go over it...' },
    },
    // Challenge 3 hint
    {
      x: 2320, y: 180, width: 48, height: 64,
      id: 'trigger_hint_3',
      eventName: 'challenge_hint',
      once: true,
      data: { message: 'The summit is close. One final function to reach the top...' },
    },
    // Level completion trigger (at the hat)
    {
      x: 2850, y: 50, width: 64, height: 64,
      id: 'trigger_hat',
      eventName: 'hat_reached',
      once: true,
      data: { message: 'The magic hat!' },
    },
  ],

  interactives: [
    // Challenge 1: Linear function terminal
    {
      x: 700, y: 670,
      id: 'terminal_challenge_1',
      type: 'terminal',
      interactionRadius: 48,
      data: {
        challenge: 'hill_linear_01',
        concept: 'linear_functions',
        objective: 'Create a rising path to reach the platform above',
        allowedOperations: ['+', '-', '*', 'x'],
        targetX: 8, targetY: 10,
        xRange: { min: 0, max: 12, step: 0.5 },
      },
    },
    // Challenge 2: Quadratic arc terminal
    {
      x: 1350, y: 420,
      id: 'terminal_challenge_2',
      type: 'terminal',
      interactionRadius: 48,
      data: {
        challenge: 'hill_quadratic_01',
        concept: 'quadratic_functions',
        objective: 'Create an arc that goes over the obstacle',
        allowedOperations: ['+', '-', '*', '^', 'x'],
        targetX: 6, targetY: 4,
        xRange: { min: 0, max: 10, step: 0.25 },
      },
    },
    // Challenge 3: Final function terminal
    {
      x: 2400, y: 170,
      id: 'terminal_challenge_3',
      type: 'terminal',
      interactionRadius: 48,
      data: {
        challenge: 'hill_combined_01',
        concept: 'functions',
        objective: 'Reach the summit! Create a path that rises steeply',
        allowedOperations: ['+', '-', '*', '/', '^', 'x', 'sqrt'],
        targetX: 5, targetY: 8,
        xRange: { min: 0, max: 8, step: 0.25 },
      },
    },
    // Energy restore item (mid-level)
    {
      x: 1100, y: 530,
      id: 'energy_orb_1',
      type: 'item',
      interactionRadius: 32,
      data: { restoreEnergy: 30 },
    },
    // Energy restore item (before final challenge)
    {
      x: 2050, y: 220,
      id: 'energy_orb_2',
      type: 'item',
      interactionRadius: 32,
      data: { restoreEnergy: 25 },
    },
    // The Magic Hat (final objective)
    {
      x: 2850, y: 50,
      id: 'magic_hat',
      type: 'item',
      interactionRadius: 48,
      data: { isMagicHat: true },
    },
  ],
};
