/**
 * PHY-P1 Screenshot Capture Script
 * Captures 16:9 screenshots of key game moments using Playwright.
 *
 * Screenshots captured:
 * 1. Menu inicial (BootScene)
 * 2. Diálogo inicial (level_intro trigger)
 * 3. Carga de dron (after solving challenge 1)
 * 4. MisionFinish (LEVEL COMPLETE screen)
 *
 * Run: node AUDIOVISUAL/capture-screenshots.mjs
 */

import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const GAME_URL = 'https://don-riko.github.io/Phypi/';
const VIEWPORT = { width: 1280, height: 720 }; // 16:9
const SCREENSHOTS_DIR = join(__dirname, 'screenshots');

// Helper to wait
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to press key for duration (hold)
async function holdKey(page, key, duration) {
  await page.keyboard.down(key);
  await wait(duration);
  await page.keyboard.up(key);
}

// Helper to type expression char by char into game terminal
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
    await wait(50);
  }
}

async function main() {
  console.log('🎮 PHY-P1 Screenshot Capture');
  console.log('============================\n');

  const browser = await chromium.launch({
    headless: false, // Need visible for Phaser/WebGL rendering
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();

  try {
    // Navigate to game
    console.log('📡 Loading game...');
    await page.goto(GAME_URL, { waitUntil: 'networkidle' });
    await wait(3000); // Wait for Phaser boot + assets

    // ════════════════════════════════════════════
    // SCREENSHOT 1: Menu Inicial (BootScene)
    // ════════════════════════════════════════════
    console.log('📸 1/4 - Capturing: Menu Inicial...');
    await wait(1000);
    await page.screenshot({
      path: join(SCREENSHOTS_DIR, '01_menu_inicial.png'),
      fullPage: false,
    });
    console.log('   ✅ Saved: 01_menu_inicial.png');

    // ════════════════════════════════════════════
    // Start New Game
    // ════════════════════════════════════════════
    console.log('\n🎮 Starting New Game...');
    await page.keyboard.press('Enter'); // Select "New Game: The Wizard Hill"
    await wait(4000); // Wait for PreloadScene + MagicHillScene load + fade in

    // ════════════════════════════════════════════
    // SCREENSHOT 2: Diálogo Inicial
    // Walk right to trigger level_intro at x:180
    // ════════════════════════════════════════════
    console.log('📸 2/4 - Capturing: Diálogo Inicial...');
    // Player spawns at x:80, needs to reach x:180
    await holdKey(page, 'ArrowRight', 1500); // Walk right
    await wait(1500); // Wait for dialogue to appear

    await page.screenshot({
      path: join(SCREENSHOTS_DIR, '02_dialogo_inicial.png'),
      fullPage: false,
    });
    console.log('   ✅ Saved: 02_dialogo_inicial.png');

    // Dismiss dialogue (click or press space/enter)
    await wait(500);
    await page.keyboard.press('Space'); // Advance dialogue
    await wait(500);
    await page.keyboard.press('Space'); // Close dialogue
    await wait(500);

    // ════════════════════════════════════════════
    // SCREENSHOT 3: Carga de Dron
    // Navigate to terminal 1 (x:560) and solve challenge
    // ════════════════════════════════════════════
    console.log('📸 3/4 - Capturing: Carga de Dron...');

    // Walk right to terminal 1 area (from ~180 to ~560)
    await holdKey(page, 'ArrowRight', 3000);
    await wait(500);

    // Jump up to platforms (player needs to climb)
    // Platform at y:1030 (x:200), then y:960 (x:350), then y:890 (x:500)
    await page.keyboard.press('ArrowUp'); // Jump
    await wait(300);
    await holdKey(page, 'ArrowRight', 800);
    await page.keyboard.press('ArrowUp'); // Jump
    await wait(300);
    await holdKey(page, 'ArrowRight', 800);
    await page.keyboard.press('ArrowUp'); // Jump
    await wait(300);
    await holdKey(page, 'ArrowRight', 1000);
    await wait(500);

    // Dismiss challenge_hint dialogue if it appears
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);

    // Interact with terminal (E key)
    await page.keyboard.press('e');
    await wait(1000);

    // Type solution for challenge 1: 0.3*x (linear, targetX=10, targetY=3)
    await typeExpression(page, '0.3*x');
    await wait(500);

    // Submit with Enter
    await page.keyboard.press('Enter');
    await wait(2000); // Wait for evaluation + drone spawn animation

    // Close terminal with Tab
    await page.keyboard.press('Tab');
    await wait(2000); // Wait for drone dialogue + activation

    await page.screenshot({
      path: join(SCREENSHOTS_DIR, '03_carga_dron.png'),
      fullPage: false,
    });
    console.log('   ✅ Saved: 03_carga_dron.png');

    // ════════════════════════════════════════════
    // SCREENSHOT 4: MisionFinish (LEVEL COMPLETE)
    // We need to solve all 3 challenges then reach hat
    // For speed, solve challenges 2 & 3, then trigger hat
    // ════════════════════════════════════════════
    console.log('📸 4/4 - Capturing: MisionFinish (Level Complete)...');

    // Dismiss drone dialogue
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);

    // Board the drone - walk to it and interact
    await page.keyboard.press('e');
    await wait(4000); // Wait for drone transport

    // After transport to x:1200, navigate to terminal 2 (x:1700)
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
    await wait(500);

    // Dismiss hint dialogue
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);

    // Terminal 2 - quadratic
    await page.keyboard.press('e');
    await wait(1000);
    await typeExpression(page, '-0.48*x^2+4.8*x');
    await wait(500);
    await page.keyboard.press('Enter');
    await wait(2000);
    await page.keyboard.press('Tab');
    await wait(2000);

    // Dismiss drone dialogue
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);

    // Board drone 2
    await page.keyboard.press('e');
    await wait(4000);

    // Navigate to terminal 3 (x:2430)
    await holdKey(page, 'ArrowRight', 2000);
    await page.keyboard.press('ArrowUp');
    await wait(300);
    await holdKey(page, 'ArrowRight', 1500);
    await page.keyboard.press('ArrowUp');
    await wait(300);
    await holdKey(page, 'ArrowRight', 1500);
    await wait(500);

    // Dismiss hint dialogue
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);

    // Terminal 3 - combined
    await page.keyboard.press('e');
    await wait(1000);
    await typeExpression(page, '2.5*x');
    await wait(500);
    await page.keyboard.press('Enter');
    await wait(2000);
    await page.keyboard.press('Tab');
    await wait(2000);

    // Dismiss drone dialogue
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);
    await page.keyboard.press('Space');
    await wait(500);

    // Board drone 3 to summit
    await page.keyboard.press('e');
    await wait(5000); // Longer transport to summit

    // Walk to hat trigger (x:3200)
    await holdKey(page, 'ArrowRight', 3000);
    await wait(1000);

    // Hat cinematic plays for ~10 seconds
    await wait(11000);

    // LEVEL COMPLETE screen should be showing now
    await wait(3000); // Wait for stars animation

    await page.screenshot({
      path: join(SCREENSHOTS_DIR, '04_mision_finish.png'),
      fullPage: false,
    });
    console.log('   ✅ Saved: 04_mision_finish.png');

    console.log('\n🎉 All screenshots captured successfully!');
    console.log(`📁 Location: ${SCREENSHOTS_DIR}`);

  } catch (error) {
    console.error('❌ Error during capture:', error.message);
    // Save error screenshot for debugging
    await page.screenshot({
      path: join(SCREENSHOTS_DIR, 'ERROR_debug.png'),
      fullPage: false,
    });
    console.log('   📸 Debug screenshot saved as ERROR_debug.png');
  } finally {
    await browser.close();
  }
}

main();
