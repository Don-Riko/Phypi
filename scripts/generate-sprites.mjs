/**
 * Sprite Generator for Phy-P1
 * Generates pixel art PNG assets using sharp.
 * Run: node scripts/generate-sprites.mjs
 */
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = join(__dirname, '..', 'assets', 'sprites');

// Ensure output directories exist
const dirs = ['player', 'world', 'ui', 'objects'];
for (const dir of dirs) {
  const path = join(ASSETS_DIR, dir);
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}

/**
 * Create a pixel buffer (RGBA) from a 2D color array.
 * Each element is [r, g, b, a] or null for transparent.
 */
function pixelsToBuffer(pixels, width, height) {
  const buf = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const pixel = pixels[y]?.[x];
      if (pixel) {
        buf[idx] = pixel[0];     // R
        buf[idx + 1] = pixel[1]; // G
        buf[idx + 2] = pixel[2]; // B
        buf[idx + 3] = pixel[3] ?? 255; // A
      } else {
        buf[idx + 3] = 0; // Transparent
      }
    }
  }
  return buf;
}

/**
 * Save a pixel array as PNG.
 */
async function savePNG(pixels, width, height, filename) {
  const buf = pixelsToBuffer(pixels, width, height);
  await sharp(buf, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(join(ASSETS_DIR, filename));
  console.log(`  ✓ ${filename}`);
}

/**
 * Fill a rectangular region in a pixel array.
 */
function fillRect(pixels, x, y, w, h, color) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (!pixels[y + dy]) pixels[y + dy] = [];
      pixels[y + dy][x + dx] = color;
    }
  }
}

/**
 * Create a spritesheet (horizontal strip) from multiple frames.
 */
async function saveSpritesheet(frames, frameWidth, frameHeight, filename) {
  const totalWidth = frameWidth * frames.length;
  const combined = [];
  for (let y = 0; y < frameHeight; y++) {
    combined[y] = [];
    for (let f = 0; f < frames.length; f++) {
      for (let x = 0; x < frameWidth; x++) {
        combined[y][f * frameWidth + x] = frames[f][y]?.[x] || null;
      }
    }
  }
  await savePNG(combined, totalWidth, frameHeight, filename);
}

// ===== COLOR PALETTE =====
const C = {
  // Robot body
  bodyDark: [60, 60, 90, 255],
  bodyMid: [74, 74, 106, 255],
  bodyLight: [90, 90, 130, 255],
  bodyHighlight: [110, 110, 150, 255],
  // Screen
  screenBg: [0, 0, 0, 255],
  // Emotion colors
  eyeWhite: [255, 255, 255, 255],
  eyeYellow: [255, 255, 0, 255],
  eyeRed: [255, 50, 50, 255],
  eyeOrange: [255, 136, 0, 255],
  eyeGreen: [0, 255, 102, 255],
  eyeBlue: [68, 136, 255, 255],
  // Platform
  platDark: [50, 50, 80, 255],
  platMid: [70, 70, 110, 255],
  platLight: [100, 100, 140, 255],
  platTop: [130, 130, 170, 255],
  // Ground
  groundDark: [40, 40, 60, 255],
  groundMid: [55, 55, 80, 255],
  groundTop: [70, 70, 100, 255],
  // Magic
  magicPurple: [136, 68, 255, 255],
  magicGold: [255, 200, 50, 255],
  magicBlue: [100, 150, 255, 255],
  // Terminal
  termBody: [40, 40, 70, 255],
  termScreen: [0, 30, 20, 255],
  termGlow: [0, 255, 136, 255],
  // Items
  orbGlow: [255, 170, 0, 255],
  orbCenter: [255, 220, 100, 255],
  // Hat
  hatPurple: [80, 30, 140, 255],
  hatBand: [255, 200, 50, 255],
  hatDark: [50, 20, 90, 255],
  // Spike
  spikeDark: [150, 30, 30, 255],
  spikeLight: [200, 60, 60, 255],
};

// ===== PLAYER SPRITES (32x32, 6 frames for idle+walk) =====

function createRobotFrame(eyeColor, eyeOffsetX = 0, eyeOffsetY = 0, bodySquish = 0) {
  const pixels = [];
  const size = 32;

  // Body (centered cube, 22x22 main body)
  const bx = 5, by = 6 + bodySquish;
  const bw = 22, bh = 22 - bodySquish;

  // Shadow/feet
  fillRect(pixels, bx + 2, by + bh, bw - 4, 3, C.bodyDark);

  // Main body
  fillRect(pixels, bx, by, bw, bh, C.bodyMid);
  // Body highlight (top edge)
  fillRect(pixels, bx, by, bw, 2, C.bodyLight);
  // Body left highlight
  fillRect(pixels, bx, by, 2, bh, C.bodyLight);
  // Body shadow (bottom, right)
  fillRect(pixels, bx, by + bh - 2, bw, 2, C.bodyDark);
  fillRect(pixels, bx + bw - 2, by, 2, bh, C.bodyDark);

  // Screen area (16x10 inner display)
  const sx = 8, sy = 9 + bodySquish;
  const sw = 16, sh = 10;
  fillRect(pixels, sx, sy, sw, sh, C.screenBg);

  // Eyes (4x4 each)
  const lex = 10 + eyeOffsetX, ley = 11 + bodySquish + eyeOffsetY;
  const rex = 18 + eyeOffsetX, rey = 11 + bodySquish + eyeOffsetY;
  fillRect(pixels, lex, ley, 4, 4, eyeColor);
  fillRect(pixels, rex, rey, 4, 4, eyeColor);

  // Antenna
  fillRect(pixels, 15, by - 4, 2, 4, C.bodyLight);
  fillRect(pixels, 14, by - 5, 4, 2, C.bodyHighlight);

  return pixels;
}

function createWalkFrame(eyeColor, step) {
  const pixels = createRobotFrame(eyeColor, 0, 0, step % 2 === 0 ? 1 : 0);
  // Add simple leg movement indication
  const footY = 28;
  if (step % 2 === 0) {
    fillRect(pixels, 9, footY, 4, 2, C.bodyDark);
    fillRect(pixels, 19, footY + 1, 4, 2, C.bodyDark);
  } else {
    fillRect(pixels, 9, footY + 1, 4, 2, C.bodyDark);
    fillRect(pixels, 19, footY, 4, 2, C.bodyDark);
  }
  return pixels;
}

function createJumpFrame(eyeColor) {
  const pixels = createRobotFrame(eyeColor, 0, -1, -1);
  // Squished down slightly, eyes looking up
  // Jet effect below
  fillRect(pixels, 12, 29, 2, 2, C.magicBlue);
  fillRect(pixels, 18, 29, 2, 2, C.magicBlue);
  return pixels;
}

async function generatePlayerSprites() {
  console.log('Generating player sprites...');

  // Idle animation (4 frames: normal, blink, normal, slight move)
  const idleFrames = [
    createRobotFrame(C.eyeWhite),
    createRobotFrame(C.eyeWhite),
    createRobotFrame(C.eyeWhite, 0, 0, 1), // tiny squish
    createRobotFrame(C.eyeWhite),
  ];
  await saveSpritesheet(idleFrames, 32, 32, 'player/phyp1_idle.png');

  // Walk animation (4 frames)
  const walkFrames = [
    createWalkFrame(C.eyeWhite, 0),
    createWalkFrame(C.eyeWhite, 1),
    createWalkFrame(C.eyeWhite, 2),
    createWalkFrame(C.eyeWhite, 3),
  ];
  await saveSpritesheet(walkFrames, 32, 32, 'player/phyp1_walk.png');

  // Jump (single frame)
  await savePNG(createJumpFrame(C.eyeWhite), 32, 32, 'player/phyp1_jump.png');

  // Emotional state sprites (single frames each)
  const emotions = [
    ['normal', C.eyeWhite],
    ['alert', C.eyeYellow],
    ['danger', C.eyeRed],
    ['confused', C.eyeOrange],
    ['success', C.eyeGreen],
    ['processing', C.eyeBlue],
  ];
  for (const [name, color] of emotions) {
    await savePNG(createRobotFrame(color), 32, 32, `player/phyp1_${name}.png`);
  }
}

// ===== WORLD TILES (32x32) =====

async function generateWorldTiles() {
  console.log('Generating world tiles...');

  // Platform tile
  const platform = [];
  fillRect(platform, 0, 0, 32, 32, C.platMid);
  fillRect(platform, 0, 0, 32, 4, C.platTop);    // Top highlight
  fillRect(platform, 0, 4, 32, 2, C.platLight);   // Secondary highlight
  fillRect(platform, 0, 28, 32, 4, C.platDark);   // Bottom shadow
  // Subtle texture dots
  for (let i = 0; i < 8; i++) {
    const dx = (i * 7 + 3) % 30;
    const dy = 10 + (i * 11) % 15;
    fillRect(platform, dx, dy, 2, 2, C.platLight);
  }
  await savePNG(platform, 32, 32, 'world/platform.png');

  // Ground tile
  const ground = [];
  fillRect(ground, 0, 0, 32, 32, C.groundMid);
  fillRect(ground, 0, 0, 32, 3, C.groundTop);
  fillRect(ground, 0, 28, 32, 4, C.groundDark);
  // Dirt texture
  for (let i = 0; i < 6; i++) {
    const dx = (i * 9 + 2) % 28;
    const dy = 8 + (i * 7) % 18;
    fillRect(ground, dx, dy, 3, 2, C.groundDark);
  }
  await savePNG(ground, 32, 32, 'world/ground.png');

  // Magic platform (purple-tinted)
  const magicPlat = [];
  fillRect(magicPlat, 0, 0, 32, 32, [60, 40, 100, 255]);
  fillRect(magicPlat, 0, 0, 32, 4, [120, 80, 180, 255]);
  fillRect(magicPlat, 0, 4, 32, 2, [90, 60, 140, 255]);
  fillRect(magicPlat, 0, 28, 32, 4, [40, 25, 70, 255]);
  // Sparkle dots
  fillRect(magicPlat, 5, 14, 2, 2, C.magicGold);
  fillRect(magicPlat, 20, 18, 2, 2, C.magicGold);
  fillRect(magicPlat, 12, 22, 2, 2, C.magicPurple);
  await savePNG(magicPlat, 32, 32, 'world/magic_platform.png');

  // Spike tile (32x16)
  const spike = [];
  for (let i = 0; i < 4; i++) {
    const sx = i * 8;
    // Triangle spike
    for (let row = 0; row < 14; row++) {
      const halfWidth = Math.floor((14 - row) * 4 / 14);
      const cx = sx + 4;
      for (let dx = -halfWidth; dx <= halfWidth; dx++) {
        const px = cx + dx;
        if (px >= 0 && px < 32) {
          if (!spike[row]) spike[row] = [];
          spike[row][px] = row < 4 ? C.spikeLight : C.spikeDark;
        }
      }
    }
  }
  // Base
  fillRect(spike, 0, 14, 32, 2, C.spikeDark);
  await savePNG(spike, 32, 16, 'world/spike.png');
}

// ===== OBJECTS =====

async function generateObjects() {
  console.log('Generating objects...');

  // Terminal (32x40)
  const terminal = [];
  // Monitor body
  fillRect(terminal, 4, 2, 24, 24, C.termBody);
  fillRect(terminal, 6, 4, 20, 16, C.termScreen);
  // Screen glow lines
  fillRect(terminal, 8, 7, 14, 1, C.termGlow);
  fillRect(terminal, 8, 10, 10, 1, C.termGlow);
  fillRect(terminal, 8, 13, 12, 1, C.termGlow);
  fillRect(terminal, 8, 16, 8, 1, C.termGlow);
  // Monitor frame highlight
  fillRect(terminal, 4, 2, 24, 1, [80, 80, 120, 255]);
  // Stand
  fillRect(terminal, 12, 26, 8, 4, C.termBody);
  // Base
  fillRect(terminal, 8, 30, 16, 3, C.termBody);
  fillRect(terminal, 8, 30, 16, 1, [80, 80, 120, 255]);
  // LED indicator
  fillRect(terminal, 14, 22, 4, 2, C.termGlow);
  await savePNG(terminal, 32, 40, 'objects/terminal.png');

  // Energy orb (16x16)
  const orb = [];
  // Outer glow
  fillRect(orb, 4, 4, 8, 8, C.orbGlow);
  fillRect(orb, 3, 5, 10, 6, C.orbGlow);
  fillRect(orb, 5, 3, 6, 10, C.orbGlow);
  // Inner bright center
  fillRect(orb, 6, 6, 4, 4, C.orbCenter);
  fillRect(orb, 5, 7, 6, 2, C.orbCenter);
  fillRect(orb, 7, 5, 2, 6, C.orbCenter);
  // Sparkle
  fillRect(orb, 7, 2, 2, 1, [255, 255, 200, 200]);
  fillRect(orb, 12, 7, 1, 2, [255, 255, 200, 200]);
  await savePNG(orb, 16, 16, 'objects/energy_orb.png');

  // Magic hat (32x32)
  const hat = [];
  // Brim
  fillRect(hat, 4, 22, 24, 4, C.hatPurple);
  fillRect(hat, 2, 22, 28, 2, C.hatPurple);
  fillRect(hat, 4, 24, 24, 2, C.hatDark);
  // Cone
  fillRect(hat, 8, 6, 16, 16, C.hatPurple);
  fillRect(hat, 10, 4, 12, 4, C.hatPurple);
  fillRect(hat, 12, 2, 8, 4, C.hatPurple);
  fillRect(hat, 14, 0, 4, 3, C.hatPurple);
  // Tip fold
  fillRect(hat, 16, 0, 4, 2, C.hatDark);
  fillRect(hat, 18, 2, 3, 3, C.hatDark);
  // Band
  fillRect(hat, 8, 18, 16, 3, C.hatBand);
  // Star on band
  fillRect(hat, 15, 19, 2, 1, [255, 255, 255, 255]);
  // Sparkles
  fillRect(hat, 6, 8, 2, 2, C.magicGold);
  fillRect(hat, 22, 12, 2, 2, C.magicGold);
  fillRect(hat, 10, 14, 1, 1, C.magicGold);
  await savePNG(hat, 32, 32, 'objects/magic_hat.png');

  // Checkpoint flag (16x32)
  const flag = [];
  // Pole
  fillRect(flag, 7, 4, 2, 28, [100, 100, 140, 255]);
  // Flag (when inactive - gray)
  fillRect(flag, 9, 4, 6, 8, [80, 80, 100, 255]);
  fillRect(flag, 9, 12, 4, 1, [80, 80, 100, 255]);
  // Base
  fillRect(flag, 4, 30, 8, 2, [70, 70, 100, 255]);
  await savePNG(flag, 16, 32, 'objects/checkpoint.png');

  // Checkpoint active (16x32)
  const flagActive = [];
  fillRect(flagActive, 7, 4, 2, 28, [100, 200, 150, 255]);
  fillRect(flagActive, 9, 4, 6, 8, C.eyeGreen);
  fillRect(flagActive, 9, 12, 4, 1, C.eyeGreen);
  fillRect(flagActive, 4, 30, 8, 2, [70, 170, 120, 255]);
  // Glow
  fillRect(flagActive, 11, 6, 2, 2, [200, 255, 200, 255]);
  await savePNG(flagActive, 16, 32, 'objects/checkpoint_active.png');
}

// ===== UI SPRITES =====

async function generateUI() {
  console.log('Generating UI sprites...');

  // Star filled (16x16)
  const star = [];
  // 5-point star approximation in pixels
  const starPixels = [
    [7, 0], [8, 0],
    [6, 1], [7, 1], [8, 1], [9, 1],
    [6, 2], [7, 2], [8, 2], [9, 2],
    [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3],
    [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4], [15, 4],
    [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [12, 5], [13, 5], [14, 5],
    [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6],
    [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [11, 7], [12, 7],
    [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8],
    [3, 9], [4, 9], [5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9], [11, 9], [12, 9],
    [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 10], [12, 10],
    [2, 11], [3, 11], [4, 11], [5, 11], [9, 11], [10, 11], [11, 11], [12, 11], [13, 11],
    [1, 12], [2, 12], [3, 12], [4, 12], [11, 12], [12, 12], [13, 12], [14, 12],
    [0, 13], [1, 13], [2, 13], [3, 13], [12, 13], [13, 13], [14, 13], [15, 13],
  ];
  for (const [x, y] of starPixels) {
    if (!star[y]) star[y] = [];
    star[y][x] = C.magicGold;
  }
  await savePNG(star, 16, 16, 'ui/star_filled.png');

  // Star empty (16x16)
  const starEmpty = [];
  for (const [x, y] of starPixels) {
    if (!starEmpty[y]) starEmpty[y] = [];
    starEmpty[y][x] = [60, 60, 80, 255];
  }
  await savePNG(starEmpty, 16, 16, 'ui/star_empty.png');

  // Energy icon (8x12)
  const energy = [];
  fillRect(energy, 2, 0, 4, 2, [0, 255, 136, 255]);
  fillRect(energy, 1, 2, 6, 8, [0, 255, 136, 255]);
  fillRect(energy, 2, 10, 4, 2, [0, 255, 136, 255]);
  // Inner dark
  fillRect(energy, 2, 3, 4, 6, [0, 180, 100, 255]);
  await savePNG(energy, 8, 12, 'ui/energy_icon.png');
}

// ===== MAIN =====

async function main() {
  console.log('=== Phy-P1 Sprite Generator ===\n');

  await generatePlayerSprites();
  await generateWorldTiles();
  await generateObjects();
  await generateUI();

  console.log('\n✓ All sprites generated successfully!');
  console.log(`  Output: ${ASSETS_DIR}`);
}

main().catch(console.error);
