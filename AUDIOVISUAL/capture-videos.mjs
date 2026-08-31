/**
 * PHY-P1 Video Capture Script
 * Records brief gameplay clips (~4s each) using Playwright's video recording.
 *
 * Videos captured:
 * 1. Escena inicial del juego (menu + start) ~4s
 * 2. Solución de challenge 1 (terminal + drone) ~4s
 * 3. Solución de challenge 2 (quadratic arc) ~4s
 * 4. Escena final (hat cinematic + level complete) ~4s
 * 5. Navegación Kiro (simulated terminal interaction) ~3s
 *
 * Run: node AUDIOVISUAL/capture-videos.mjs
 */

import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { rename, rm } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const GAME_URL = 'https://don-riko.github.io/Phypi/';
const VIEWPORT = { width: 1280, height: 720 }; // 16:9
const VIDEOS_DIR = join(__dirname, 'videos');

// Helper to wait
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to hold key
async function holdKey(page, key, duration) {
  await page.keyboard.down(key);
  await wait(duration);
  await page.keyboard.up(key);
}

// Helper to type game expression
async function typeExpression(page, expression) {
  for (const char of expression) {
    if (char === '^') {
      await page.keyboard.press('Shift+6');
    } else if (char === '*') {
      await page.keyboard.press('Shift+8');
    } else if (char === '(') {
      await page.keyboard.press('Shift+9');
    } else if (char === ')') {
      await page.keyboard.press('Shift+0');
    } else if (char === '+') {
      await page.keyboard.press('Shift+=');
    } else {
      await page.keyboard.press(char);
    }
    await wait(60);
  }
}

/**
 * Record a single video clip.
 * Creates a new browser context with video recording, performs actions, then saves.
 */
async function recordClip(browser, name, actionFn, setupFn = null) {
  console.log(`🎬 Recording: ${name}...`);

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    recordVideo: {
      dir: VIDEOS_DIR,
      size: VIEWPORT,
    },
  });

  const page = await context.newPage();

  try {
    // Load game
    await page.goto(GAME_URL, { waitUntil: 'networkidle' });
    await wait(3000); // Wait for Phaser boot

    // Run setup (navigate to the right moment)
    if (setupFn) {
      await setupFn(page);
    }

    // Record the action (this is the clip content)
    await actionFn(page);

  } catch (error) {
    console.error(`   ❌ Error: ${error.message}`);
  }

  // Close context to finalize video
  await context.close();

  // Rename the video file (Playwright uses a random hash)
  const videoPath = await page.video()?.path();
  if (videoPath) {
    const targetPath = join(VIDEOS_DIR, `${name}.webm`);
    try {
      await rename(videoPath, targetPath);
      console.log(`   ✅ Saved: ${name}.webm`);
    } catch {
      console.log(`   ⚠️  Video at: ${videoPath}`);
    }
  }
}

async function main() {
  console.log('🎮 PHY-P1 Video Capture');
  console.log('========================\n');

  const browser = await chromium.launch({
    headless: false, // Phaser requires visible rendering
  });

  try {
    // ════════════════════════════════════════════
    // VIDEO 1: Escena Inicial (~4s)
    // Shows: Menu, click New Game, transition to level
    // ════════════════════════════════════════════
    await recordClip(browser, '01_escena_inicial', async (page) => {
      // Show menu for 1.5s
      await wait(1500);

      // Press Enter to start game
      await page.keyboard.press('Enter');

      // Show loading + level start for 2.5s
      await wait(2500);
    });

    // ════════════════════════════════════════════
    // VIDEO 2: Solución Challenge 1 (~4s)
    // Shows: Opening terminal, typing expression, drone appears
    // ════════════════════════════════════════════
    await recordClip(browser, '02_solucion_challenge_1', async (page) => {
      // Terminal is open, type and submit
      await wait(500);
      await typeExpression(page, '0.3*x');
      await wait(300);
      await page.keyboard.press('Enter');
      await wait(2500); // Drone appears + notification
      await page.keyboard.press('Tab');
      await wait(700);
    }, async (page) => {
      // SETUP: Navigate to terminal 1 and open it
      await page.keyboard.press('Enter'); // Start game
      await wait(4000);

      // Walk right to trigger intro
      await holdKey(page, 'ArrowRight', 1500);
      await wait(1500);
      await page.keyboard.press('Space'); // Dismiss dialogue
      await wait(400);
      await page.keyboard.press('Space');
      await wait(400);

      // Navigate to terminal 1
      await holdKey(page, 'ArrowRight', 2000);
      await page.keyboard.press('ArrowUp');
      await wait(400);
      await holdKey(page, 'ArrowRight', 800);
      await page.keyboard.press('ArrowUp');
      await wait(400);
      await holdKey(page, 'ArrowRight', 800);
      await page.keyboard.press('ArrowUp');
      await wait(400);
      await holdKey(page, 'ArrowRight', 1200);
      await wait(500);

      // Dismiss hint
      await page.keyboard.press('Space');
      await wait(400);
      await page.keyboard.press('Space');
      await wait(400);

      // Open terminal
      await page.keyboard.press('e');
      await wait(1000);
    });

    // ════════════════════════════════════════════
    // VIDEO 3: Solución Challenge 2 (~4s)
    // Shows: Quadratic expression, evaluation, drone hook
    // ════════════════════════════════════════════
    await recordClip(browser, '03_solucion_challenge_2', async (page) => {
      // Terminal is open, type quadratic expression
      await wait(500);
      await typeExpression(page, '-0.48*x^2+4.8*x');
      await wait(300);
      await page.keyboard.press('Enter');
      await wait(2500);
      await page.keyboard.press('Tab');
      await wait(700);
    }, async (page) => {
      // SETUP: Solve challenge 1 and navigate to terminal 2
      await page.keyboard.press('Enter');
      await wait(4000);

      // Walk and trigger intro
      await holdKey(page, 'ArrowRight', 1500);
      await wait(1500);
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);

      // Navigate to terminal 1
      await holdKey(page, 'ArrowRight', 2000);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 800);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 800);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 1200);
      await wait(400);
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);

      // Solve challenge 1
      await page.keyboard.press('e');
      await wait(800);
      await typeExpression(page, '0.3*x');
      await page.keyboard.press('Enter');
      await wait(2000);
      await page.keyboard.press('Tab');
      await wait(2000);

      // Dismiss drone dialogue
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);

      // Board drone
      await page.keyboard.press('e');
      await wait(4000);

      // Navigate to terminal 2
      await holdKey(page, 'ArrowRight', 2000);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 1500);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 1500);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 1500);
      await wait(400);

      // Dismiss hint
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);

      // Open terminal 2
      await page.keyboard.press('e');
      await wait(1000);
    });

    // ════════════════════════════════════════════
    // VIDEO 4: Escena Final (~4s)
    // Shows: LEVEL COMPLETE screen with stars
    // Note: Due to long gameplay needed, we simulate via JS injection
    // ════════════════════════════════════════════
    await recordClip(browser, '04_escena_final', async (page) => {
      // The LEVEL COMPLETE should already be showing from setup
      await wait(4000); // Record the stars animation + results
    }, async (page) => {
      // SETUP: Use JS injection to fast-forward to level complete
      await page.keyboard.press('Enter'); // Start game
      await wait(4000);

      // Inject: simulate completing all 3 challenges and show level complete
      await page.evaluate(() => {
        // Access Phaser game instance
        const game = window.__PHASER_GAME__ ||
          document.querySelector('canvas')?.__phaser_game ||
          (window.Phaser && Phaser.GAMES && Phaser.GAMES[0]);

        if (game) {
          const scene = game.scene.getScene('MagicHillScene');
          if (scene) {
            // Force challenge count and trigger level complete
            scene.challengesSolved = 3;
            scene.hatCollected = true;
            if (scene.showLevelComplete) {
              scene.showLevelComplete();
            }
          }
        }
      }).catch(() => {
        // If injection fails, just record whatever is on screen
        console.log('   ⚠️  JS injection failed - recording current state');
      });

      await wait(1000); // Let level complete screen render
    });

    // ════════════════════════════════════════════
    // VIDEO 5: Navegación Kiro (~3s)
    // Shows: A simulated Kiro terminal session
    // We'll show the game's terminal UI interaction as proxy
    // ════════════════════════════════════════════
    await recordClip(browser, '05_navegacion_kiro', async (page) => {
      // Show terminal interaction - typing a command
      await wait(500);

      // Simulate typing in the game terminal as if it were Kiro
      await typeExpression(page, '2.5*x');
      await wait(500);
      await page.keyboard.press('Enter');
      await wait(2000);
    }, async (page) => {
      // SETUP: Get to a terminal and open it
      await page.keyboard.press('Enter');
      await wait(4000);

      // Walk to intro
      await holdKey(page, 'ArrowRight', 1500);
      await wait(1500);
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);

      // Navigate to terminal 1
      await holdKey(page, 'ArrowRight', 2000);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 800);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 800);
      await page.keyboard.press('ArrowUp');
      await wait(300);
      await holdKey(page, 'ArrowRight', 1200);
      await wait(400);
      await page.keyboard.press('Space');
      await wait(300);
      await page.keyboard.press('Space');
      await wait(300);

      // Open terminal
      await page.keyboard.press('e');
      await wait(1000);
    });

    console.log('\n🎉 All videos captured successfully!');
    console.log(`📁 Location: ${VIDEOS_DIR}`);
    console.log('\n💡 Note: Videos are in .webm format (VP8 codec).');
    console.log('   Convert to MP4 with: ffmpeg -i input.webm -c:v libx264 output.mp4');

  } catch (error) {
    console.error('❌ Fatal error:', error.message);
  } finally {
    await browser.close();
  }
}

main();
