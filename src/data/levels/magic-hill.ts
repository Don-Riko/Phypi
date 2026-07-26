import { LevelData } from '../../systems/LevelLoader';

/**
 * Magic Hill - First playable scenario (redesigned with impossible gaps).
 *
 * The gaps between challenge sections are deliberately too large/high
 * for normal platforming. The player MUST solve mathematical challenges
 * to summon drone allies that transport them across.
 *
 * Challenge 1: Linear path (long horizontal gap, drone as platform)
 * Challenge 2: Quadratic arc (high vertical gap, drone carries via hook)
 * Challenge 3: Steep rise (extreme height, drone hook to summit)
 */
export const MAGIC_HILL_LEVEL: LevelData = {
  id: 'magic_hill',
  title: 'The Wizard Hill',
  worldWidth: 3600,
  worldHeight: 1200,
  playerSpawn: { x: 80, y: 1050 },

  platforms: [
    // ══════════════════════════════════════════
    // SECTION 1: Start area (safe platforming)
    // ══════════════════════════════════════════
    { x: 0, y: 1120, width: 22, type: 'static' },       // Ground floor
    { x: 200, y: 1030, width: 4, type: 'static' },       // Small step up
    { x: 350, y: 960, width: 3, type: 'static' },        // Step
    { x: 500, y: 890, width: 5, type: 'static' },        // Terminal 1 platform

    // ══════════════════════════════════════════
    // GAP 1: IMPOSSIBLE horizontal gap (~600px wide)
    // Only a straight drone platform can cross this
    // ══════════════════════════════════════════
    // (nothing here — the gap IS the challenge)

    // Landing platform after gap 1
    { x: 1200, y: 890, width: 6, type: 'static' },       // Target of challenge 1

    // ══════════════════════════════════════════
    // SECTION 2: Climb to challenge 2
    // ══════════════════════════════════════════
    { x: 1350, y: 810, width: 3, type: 'static' },
    { x: 1500, y: 730, width: 4, type: 'static' },
    { x: 1650, y: 650, width: 5, type: 'static' },       // Terminal 2 platform

    // ══════════════════════════════════════════
    // GAP 2: IMPOSSIBLE vertical gap (~400px up)
    // Target is WAY above — needs arc trajectory (hook mode)
    // ══════════════════════════════════════════

    // Landing platform after gap 2 (very high up)
    { x: 1900, y: 280, width: 6, type: 'static' },       // Target of challenge 2

    // ══════════════════════════════════════════
    // SECTION 3: Path to challenge 3
    // ══════════════════════════════════════════
    { x: 2080, y: 230, width: 3, type: 'static' },
    { x: 2220, y: 180, width: 4, type: 'static' },
    { x: 2380, y: 150, width: 5, type: 'static' },       // Terminal 3 platform

    // ══════════════════════════════════════════
    // GAP 3: IMPOSSIBLE climb (~500px up + distance)
    // Extreme height — needs steep function (hook mode)
    // ══════════════════════════════════════════

    // Summit landing
    { x: 2800, y: -150, width: 6, type: 'static' },      // Target of challenge 3

    // ══════════════════════════════════════════
    // SUMMIT: Magic Hat location — long platform like a hilltop
    // ══════════════════════════════════════════
    { x: 2750, y: -190, width: 30, type: 'static' },     // Long summit plateau

    // ══════════════════════════════════════════
    // Decoration / minor exploration platforms
    // ══════════════════════════════════════════
    { x: 700, y: 1050, width: 3, type: 'static' },       // Edge platform (can't reach gap 1 target from here)
    { x: 1100, y: 1000, width: 2, type: 'static' },      // Teaser platform (still too far)
    { x: 1700, y: 500, width: 2, type: 'moving', moveAxis: 'y', moveRange: 40, moveSpeed: 20 },
  ],

  obstacles: [
    // Spikes at the bottom of gap 1
    { x: 850, y: 1105, width: 192, height: 16, type: 'spike', damage: 20 },
    // Spikes at bottom of gap 2 area
    { x: 1750, y: 1105, width: 128, height: 16, type: 'spike', damage: 20 },
    // Dangerous zone near summit
    { x: 2600, y: 135, width: 64, height: 16, type: 'spike', damage: 25 },
  ],

  checkpoints: [
    { x: 530, y: 860, id: 'cp_challenge_1' },
    { x: 1230, y: 860, id: 'cp_after_gap_1' },
    { x: 1680, y: 620, id: 'cp_challenge_2' },
    { x: 1930, y: 250, id: 'cp_after_gap_2' },
    { x: 2410, y: 120, id: 'cp_challenge_3' },
    { x: 2830, y: -220, id: 'cp_summit' },
  ],

  triggers: [
    // Introduction
    {
      x: 180, y: 1010, width: 64, height: 128,
      id: 'trigger_intro',
      eventName: 'level_intro',
      once: true,
      data: { message: 'A mysterious transmission...\n"Find... bright object... top of mountain..."' },
    },
    // Challenge 1 hint — the gap is obviously uncrossable
    {
      x: 620, y: 870, width: 48, height: 64,
      id: 'trigger_hint_1',
      eventName: 'challenge_hint',
      once: true,
      data: { message: 'The path ahead is broken. This gap is too wide to jump...\nPerhaps a straight path could bridge it.' },
    },
    // Challenge 2 hint — the target is way above
    {
      x: 1620, y: 630, width: 48, height: 64,
      id: 'trigger_hint_2',
      eventName: 'challenge_hint',
      once: true,
      data: { message: 'The next platform is impossibly high above.\nAn arc might reach it...' },
    },
    // Challenge 3 hint
    {
      x: 2350, y: 130, width: 48, height: 64,
      id: 'trigger_hint_3',
      eventName: 'challenge_hint',
      once: true,
      data: { message: 'The summit is far above. One final function to reach the top...' },
    },
    // Hat trigger
    {
      x: 3200, y: -220, width: 100, height: 64,
      id: 'trigger_hat',
      eventName: 'hat_reached',
      once: true,
      data: { message: 'The magic hat!' },
    },
  ],

  interactives: [
    // Challenge 1: Linear — drone as PLATFORM across wide gap
    {
      x: 560, y: 860,
      id: 'terminal_challenge_1',
      type: 'terminal',
      interactionRadius: 48,
      data: {
        challenge: 'hill_linear_01',
        concept: 'linear_functions',
        objective: 'Build a straight path to cross the gap (drone will follow it)',
        allowedOperations: ['+', '-', '*', 'x'],
        targetX: 10, targetY: 3,
        xRange: { min: 0, max: 14, step: 0.5 },
        droneMode: 'platform',
        droneTargetY: 890,
      },
    },
    // Challenge 2: Quadratic arc — drone HOOKS player up
    {
      x: 1700, y: 620,
      id: 'terminal_challenge_2',
      type: 'terminal',
      interactionRadius: 48,
      data: {
        challenge: 'hill_quadratic_01',
        concept: 'quadratic_functions',
        objective: 'Create an arc that reaches the high platform (drone will carry you)',
        allowedOperations: ['+', '-', '*', '^', 'x'],
        targetX: 5, targetY: 12,
        xRange: { min: 0, max: 8, step: 0.25 },
        droneMode: 'hook',
        droneTargetY: 280,
      },
    },
    // Challenge 3: Steep function — drone HOOKS to summit
    {
      x: 2430, y: 120,
      id: 'terminal_challenge_3',
      type: 'terminal',
      interactionRadius: 48,
      data: {
        challenge: 'hill_combined_01',
        concept: 'functions',
        objective: 'Reach the summit! Create a steep rising path (drone carries you up)',
        allowedOperations: ['+', '-', '*', '/', '^', 'x', 'sqrt'],
        targetX: 6, targetY: 15,
        xRange: { min: 0, max: 8, step: 0.25 },
        droneMode: 'hook',
        droneTargetY: -150,
      },
    },
    // Energy items
    {
      x: 400, y: 860, id: 'energy_orb_1', type: 'item',
      interactionRadius: 32, data: { restoreEnergy: 30 },
    },
    {
      x: 1400, y: 780, id: 'energy_orb_2', type: 'item',
      interactionRadius: 32, data: { restoreEnergy: 25 },
    },
    {
      x: 2250, y: 150, id: 'energy_orb_3', type: 'item',
      interactionRadius: 32, data: { restoreEnergy: 25 },
    },
    // Magic Hat (center of summit plateau)
    {
      x: 3200, y: -220, id: 'magic_hat', type: 'item',
      interactionRadius: 48, data: { isMagicHat: true },
    },
  ],
};
