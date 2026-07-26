import Phaser from 'phaser';

/**
 * Runs the end-of-level escape cinematic on the given scene.
 * All visuals use inline graphics at proper depth (above backdrop, below letterbox).
 * Dialogue boxes are rendered inline at depth 650.
 */
export function playEscapeCinematic(scene: Phaser.Scene, onComplete: () => void): void {
  const { width, height } = scene.cameras.main;
  const groundY = height * 0.72;

  // ── Backdrop ──
  const bg = scene.add.graphics().setScrollFactor(0).setDepth(500);
  bg.fillStyle(0x080818, 1);
  bg.fillRect(0, 0, width, height);
  bg.fillStyle(0x151530, 1);
  bg.fillRect(0, groundY, width, height - groundY);
  bg.lineStyle(1, 0x2a2a4a, 0.6);
  bg.lineBetween(0, groundY, width, groundY);

  // Letterbox
  const lb = scene.add.graphics().setScrollFactor(0).setDepth(800);
  lb.fillStyle(0x000000, 1);
  lb.fillRect(0, 0, width, 40);
  lb.fillRect(0, height - 40, width, 40);

  // ── Characters ──
  const camOff = { x: 0 };
  const robotPos = { x: width * 0.6, y: groundY - 20 };
  const wizPos = { x: -60 };

  const robotGfx = scene.add.graphics().setScrollFactor(0).setDepth(550);
  const hatGfx = scene.add.graphics().setScrollFactor(0).setDepth(555);
  const auraGfx = scene.add.graphics().setScrollFactor(0).setDepth(545);
  const wizGfx = scene.add.graphics().setScrollFactor(0).setDepth(550);

  const drawRobot = (eyes: number) => {
    robotGfx.clear();
    const rx = robotPos.x - camOff.x;
    robotGfx.fillStyle(0x4a4a6a, 1);
    robotGfx.fillRect(rx - 16, robotPos.y - 16, 32, 32);
    robotGfx.fillStyle(0x000000, 1);
    robotGfx.fillRect(rx - 12, robotPos.y - 12, 24, 14);
    robotGfx.fillStyle(eyes, 1);
    robotGfx.fillRect(rx - 8, robotPos.y - 8, 5, 5);
    robotGfx.fillRect(rx + 3, robotPos.y - 8, 5, 5);
  };

  const drawHat = (hx: number, hy: number) => {
    hatGfx.clear();
    hatGfx.fillStyle(0x8030e0, 1);
    hatGfx.fillRect(hx - 10, hy - 18, 20, 18);
    hatGfx.fillRect(hx - 6, hy - 24, 12, 8);
    hatGfx.fillStyle(0x6020c0, 1);
    hatGfx.fillRect(hx - 14, hy, 28, 5);
    hatGfx.fillStyle(0xffcc00, 1);
    hatGfx.fillRect(hx - 10, hy - 3, 20, 3);
  };

  const drawWizard = () => {
    wizGfx.clear();
    const wx = wizPos.x - camOff.x;
    if (wx < -60 || wx > width + 60) return;
    wizGfx.fillStyle(0x5020a0, 1);
    wizGfx.fillRect(wx - 16, groundY - 54, 32, 54);
    wizGfx.fillStyle(0x8030d0, 1);
    wizGfx.fillRect(wx - 12, groundY - 78, 24, 26);
    wizGfx.fillRect(wx - 8, groundY - 86, 16, 10);
    wizGfx.fillStyle(0xff2222, 1);
    wizGfx.fillRect(wx - 7, groundY - 44, 5, 5);
    wizGfx.fillRect(wx + 2, groundY - 44, 5, 5);
    wizGfx.fillStyle(0xffcc00, 1);
    wizGfx.fillRect(wx - 12, groundY - 54, 24, 3);
  };

  // Inline dialogue at proper depth
  const showText = (speaker: string, msg: string, side: 'left'|'right', dur: number = 2800) => {
    const bx = scene.add.graphics().setScrollFactor(0).setDepth(650);
    const boxY = height - 125;
    bx.fillStyle(0x080818, 0.93);
    bx.fillRoundedRect(14, boxY, width - 28, 65, 6);
    bx.lineStyle(1, side === 'left' ? 0x00ff88 : 0x4488ff, 0.5);
    bx.strokeRoundedRect(14, boxY, width - 28, 65, 6);
    const nm = scene.add.text(side === 'left' ? 24 : width - 24, boxY + 6, speaker, {
      fontFamily: 'monospace', fontSize: '9px', color: side === 'left' ? '#00ff88' : '#4488ff',
    }).setScrollFactor(0).setDepth(651).setOrigin(side === 'left' ? 0 : 1, 0);
    const tx = scene.add.text(24, boxY + 22, msg, {
      fontFamily: 'monospace', fontSize: '11px', color: '#eeeeff',
      wordWrap: { width: width - 60 },
    }).setScrollFactor(0).setDepth(651);
    scene.time.delayedCall(dur, () => { bx.destroy(); nm.destroy(); tx.destroy(); });
  };

  // Initial draw
  drawRobot(0xffffff);
  drawHat(robotPos.x - camOff.x, robotPos.y - 28);

  // ═══ 0.5s: Wizard enters from left ═══
  scene.time.delayedCall(500, () => {
    scene.tweens.add({ targets: wizPos, x: width * 0.25, duration: 1500, ease: 'Sine.easeOut', onUpdate: () => drawWizard() });
  });

  // ═══ 2.5s: Wizard dialogue ═══
  scene.time.delayedCall(2500, () => {
    showText('Wizard', 'YOU! That hat belongs to ME!\nI will catch you, little robot!', 'left', 3000);
  });

  // ═══ 5.5s: Robot startled — jump + hat enchantment ═══
  scene.time.delayedCall(5500, () => {
    drawRobot(0xff3333);
    scene.tweens.add({ targets: robotPos, y: groundY - 65, duration: 250, yoyo: true, ease: 'Quad.easeOut', onUpdate: () => drawRobot(0xff3333) });
    const hatY = { v: robotPos.y - 28 };
    scene.tweens.add({
      targets: hatY, v: robotPos.y - 85, duration: 400, yoyo: true, ease: 'Quad.easeOut',
      onUpdate: () => drawHat(robotPos.x - camOff.x, hatY.v),
      onComplete: () => {
        drawHat(robotPos.x - camOff.x, robotPos.y - 28);
        scene.tweens.addCounter({ from: 0, to: 1, duration: 600, yoyo: true, repeat: 3,
          onUpdate: (tw) => {
            const v = tw.getValue();
            auraGfx.clear();
            auraGfx.fillStyle(0xffcc00, 0.12 + v * 0.2);
            auraGfx.fillCircle(robotPos.x - camOff.x, robotPos.y - 10, 28 + v * 12);
            auraGfx.fillStyle(0xffffff, v * 0.6);
            auraGfx.fillCircle(robotPos.x - camOff.x - 16, robotPos.y - 28, 2);
            auraGfx.fillCircle(robotPos.x - camOff.x + 14, robotPos.y + 2, 2);
          },
          onComplete: () => auraGfx.clear(),
        });
      },
    });
  });

  // ═══ 7.5s: Robot reacts ═══
  scene.time.delayedCall(7500, () => { drawRobot(0xffff00); showText('Phy-P1', 'Something changed... Power detected!', 'right', 2500); });

  // ═══ 10s: Wizard angry ═══
  scene.time.delayedCall(10000, () => { showText('Wizard', 'NO! The hat chose YOU?! Give it back!', 'left', 2500); });

  // ═══ 12.5s: Escape ═══
  scene.time.delayedCall(12500, () => { showText('Phy-P1', 'Danger! Initiating escape protocol!', 'right', 2000); });

  // ═══ 14.5s: Robot runs right with camera following ═══
  scene.time.delayedCall(14500, () => {
    scene.tweens.add({
      targets: robotPos, x: width * 2.2, duration: 4000, ease: 'Quad.easeIn',
      onUpdate: () => {
        camOff.x = Math.max(0, robotPos.x - width * 0.6);
        drawRobot(0xff3333);
        drawHat(robotPos.x - camOff.x, robotPos.y - 28);
        drawWizard();
        // Redraw ground with scroll feel
        bg.clear();
        bg.fillStyle(0x080818, 1);
        bg.fillRect(0, 0, width, height);
        bg.fillStyle(0x151530, 1);
        bg.fillRect(0, groundY, width, height - groundY);
        bg.lineStyle(1, 0x2a2a4a, 0.6);
        bg.lineBetween(0, groundY, width, groundY);
      },
    });
  });

  // ═══ 18.5s: Cliff + call drone ═══
  scene.time.delayedCall(18500, () => {
    bg.fillStyle(0x000000, 1);
    bg.fillRect(width - 35, groundY, 35, height - groundY);
    drawRobot(0xff8800);
    showText('Phy-P1', 'Dead end... Calling ally!\nDrone-X1, respond!', 'right', 2500);
  });
  scene.time.delayedCall(21000, () => { showText('Drone-X1', 'Extraction confirmed. Hold on tight!', 'left', 2500); });

  // ═══ 23s: Drone descends ═══
  scene.time.delayedCall(23000, () => {
    const droneGfx = scene.add.graphics().setScrollFactor(0).setDepth(560);
    const dp = { x: robotPos.x - camOff.x, y: -40 };

    const drawDrone = () => {
      droneGfx.clear();
      droneGfx.fillStyle(0x3a3a5a, 1);
      droneGfx.fillRect(dp.x - 24, dp.y - 12, 48, 24);
      droneGfx.fillStyle(0x000000, 1);
      droneGfx.fillRect(dp.x - 12, dp.y - 8, 24, 14);
      droneGfx.fillStyle(0x00ff66, 1);
      droneGfx.fillRect(dp.x - 8, dp.y - 4, 5, 5);
      droneGfx.fillRect(dp.x + 3, dp.y - 4, 5, 5);
      droneGfx.fillStyle(0xff8800, 0.8);
      droneGfx.fillRect(dp.x - 22, dp.y + 12, 4, 6);
      droneGfx.fillRect(dp.x + 18, dp.y + 12, 4, 6);
      droneGfx.lineStyle(2, 0x888899, 0.7);
      droneGfx.lineBetween(dp.x, dp.y + 12, robotPos.x - camOff.x, robotPos.y - 16);
    };

    // Descend
    scene.tweens.add({ targets: dp, y: robotPos.y - 55, duration: 1500, ease: 'Sine.easeOut', onUpdate: () => drawDrone() });

    // ═══ 24.5s: Drone hovers 3 seconds ═══
    scene.time.delayedCall(1500, () => {
      let hoverT = 0;
      const hover = scene.time.addEvent({
        delay: 50, repeat: 60,
        callback: () => { hoverT++; dp.y = robotPos.y - 55 + Math.sin(hoverT * 0.2) * 3; drawDrone(); drawRobot(0x4488ff); },
      });

      // ═══ 27.5s: Fly into cave ═══
      scene.time.delayedCall(3000, () => {
        hover.destroy();
        bg.fillStyle(0x020208, 1);
        bg.fillCircle(width + 30, groundY - 30, 65);

        scene.tweens.add({
          targets: dp, x: width + 100, y: groundY - 50,
          duration: 2000, ease: 'Sine.easeIn',
          onUpdate: () => {
            droneGfx.clear();
            droneGfx.fillStyle(0x3a3a5a, 1);
            droneGfx.fillRect(dp.x - 24, dp.y - 12, 48, 24);
            droneGfx.fillStyle(0x00ff66, 1);
            droneGfx.fillRect(dp.x - 8, dp.y - 4, 5, 5);
            droneGfx.fillRect(dp.x + 3, dp.y - 4, 5, 5);
            droneGfx.fillStyle(0xff8800, 0.8);
            droneGfx.fillRect(dp.x - 22, dp.y + 12, 4, 6);
            droneGfx.fillRect(dp.x + 18, dp.y + 12, 4, 6);
            // Robot attached below
            robotGfx.clear();
            robotGfx.fillStyle(0x4a4a6a, 1);
            robotGfx.fillRect(dp.x - 16, dp.y + 30, 32, 32);
            robotGfx.fillStyle(0x000000, 1);
            robotGfx.fillRect(dp.x - 12, dp.y + 34, 24, 14);
            robotGfx.fillStyle(0x4488ff, 1);
            robotGfx.fillRect(dp.x - 8, dp.y + 38, 5, 5);
            robotGfx.fillRect(dp.x + 3, dp.y + 38, 5, 5);
            // Hook line
            droneGfx.lineStyle(2, 0x888899, 0.7);
            droneGfx.lineBetween(dp.x, dp.y + 12, dp.x, dp.y + 30);
            // Hat on robot
            hatGfx.clear();
            hatGfx.fillStyle(0x8030e0, 1);
            hatGfx.fillRect(dp.x - 10, dp.y + 14, 20, 16);
            hatGfx.fillStyle(0xffcc00, 1);
            hatGfx.fillRect(dp.x - 10, dp.y + 27, 20, 3);
          },
          onComplete: () => {
            const endTxt = scene.add.text(width / 2, height / 2, 'To be continued...', {
              fontFamily: 'monospace', fontSize: '18px', color: '#8844ff',
            }).setOrigin(0.5).setScrollFactor(0).setDepth(900).setAlpha(0);
            scene.tweens.add({ targets: endTxt, alpha: 1, duration: 1000 });
            scene.time.delayedCall(3500, () => {
              scene.cameras.main.fadeOut(1000, 0, 0, 0);
              scene.cameras.main.once('camerafadeoutcomplete', () => onComplete());
            });
          },
        });
      });
    });
  });
}
