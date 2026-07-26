import Phaser from 'phaser';
import { EventBus } from '../systems/EventBus';
import { SaveManager } from '../systems/SaveManager';

/**
 * PauseMenu - In-game overlay activated by [Esc].
 *
 * Options:
 * - [R] Reset Mission: restart the current level from the beginning
 * - [Q] Quit to Main Menu: return to title screen
 * - [T] Tutorial Mode: toggle hints in terminals (shows formula structure)
 *
 * The menu pauses the game while visible and blocks player input.
 */
export class PauseMenu {
  private scene: Phaser.Scene;
  private container!: Phaser.GameObjects.Container;
  private isVisible: boolean = false;
  private tutorialEnabled: boolean = false;
  private blockCheckFn: (() => boolean) | null = null;

  // UI elements
  private overlay!: Phaser.GameObjects.Graphics;
  private titleText!: Phaser.GameObjects.Text;
  private optionTexts: Phaser.GameObjects.Text[] = [];
  private tutorialStatusText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.tutorialEnabled = SaveManager.getData().settings.tutorialMode ?? false;
    this.createUI();
    this.setupInput();
  }

  /**
   * Set a function that returns true when pause should be blocked.
   * Used to prevent Esc opening pause while terminal is active.
   */
  setBlockCheck(fn: () => boolean): void {
    this.blockCheckFn = fn;
  }

  private isBlocked(): boolean {
    return this.blockCheckFn ? this.blockCheckFn() : false;
  }

  /**
   * Check if the pause menu is currently showing.
   */
  isOpen(): boolean {
    return this.isVisible;
  }

  /**
   * Check if tutorial mode is enabled.
   */
  isTutorialMode(): boolean {
    return this.tutorialEnabled;
  }

  /**
   * Toggle menu visibility.
   */
  toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  private show(): void {
    this.isVisible = true;
    this.container.setVisible(true);
    this.scene.physics.pause();
    this.updateTutorialStatus();
  }

  private hide(): void {
    this.isVisible = false;
    this.container.setVisible(false);
    this.scene.physics.resume();
  }

  private createUI(): void {
    const { width, height } = this.scene.cameras.main;

    this.container = this.scene.add.container(0, 0);
    this.container.setScrollFactor(0);
    this.container.setDepth(500);
    this.container.setVisible(false);

    // Dark overlay
    this.overlay = this.scene.add.graphics();
    this.overlay.fillStyle(0x000000, 0.8);
    this.overlay.fillRect(0, 0, width, height);
    this.container.add(this.overlay);

    // Panel background
    const panel = this.scene.add.graphics();
    panel.fillStyle(0x0a0a2e, 0.95);
    panel.fillRoundedRect(width / 2 - 180, height / 2 - 140, 360, 280, 8);
    panel.lineStyle(2, 0x8844ff, 0.7);
    panel.strokeRoundedRect(width / 2 - 180, height / 2 - 140, 360, 280, 8);
    this.container.add(panel);

    // Title
    this.titleText = this.scene.add.text(width / 2, height / 2 - 110, '▌▌ PAUSED', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#8844ff',
    }).setOrigin(0.5);
    this.container.add(this.titleText);

    // Divider
    const divider = this.scene.add.graphics();
    divider.lineStyle(1, 0x4a4a6a, 0.5);
    divider.lineBetween(width / 2 - 140, height / 2 - 80, width / 2 + 140, height / 2 - 80);
    this.container.add(divider);

    // Options
    const options = [
      { key: 'R', label: 'Reset Mission', color: '#ff6644' },
      { key: 'Q', label: 'Quit to Main Menu', color: '#ffaa00' },
      { key: 'T', label: 'Tutorial Mode', color: '#00ff88' },
    ];

    const startY = height / 2 - 50;
    const spacing = 50;

    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      const y = startY + i * spacing;

      const keyText = this.scene.add.text(width / 2 - 120, y, `[${opt.key}]`, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: opt.color,
      }).setOrigin(0, 0.5);
      this.container.add(keyText);

      const labelText = this.scene.add.text(width / 2 - 70, y, opt.label, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ccccee',
      }).setOrigin(0, 0.5);
      this.container.add(labelText);
      this.optionTexts.push(labelText);
    }

    // Tutorial mode status indicator
    this.tutorialStatusText = this.scene.add.text(width / 2 + 130, startY + 2 * spacing, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#00ff88',
    }).setOrigin(1, 0.5);
    this.container.add(this.tutorialStatusText);
    this.updateTutorialStatus();

    // Tutorial explanation
    this.hintText = this.scene.add.text(width / 2, height / 2 + 90, 
      'Tutorial Mode shows formula structure hints\nin terminals without giving exact answers.', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#666688',
      align: 'center',
    }).setOrigin(0.5);
    this.container.add(this.hintText);

    // Footer
    const footerText = this.scene.add.text(width / 2, height / 2 + 120, '[Esc] Resume', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#555577',
    }).setOrigin(0.5);
    this.container.add(footerText);
  }

  private setupInput(): void {
    if (!this.scene.input.keyboard) return;

    this.scene.input.keyboard.on('keydown-ESC', () => {
      // Don't open pause if blocked (e.g. terminal is open)
      if (!this.isVisible && this.isBlocked()) return;
      this.toggle();
    });

    this.scene.input.keyboard.on('keydown-R', () => {
      if (!this.isVisible) return;
      this.resetMission();
    });

    this.scene.input.keyboard.on('keydown-Q', () => {
      if (!this.isVisible) return;
      this.quitToMenu();
    });

    this.scene.input.keyboard.on('keydown-T', () => {
      if (!this.isVisible) return;
      this.toggleTutorial();
    });
  }

  private resetMission(): void {
    this.hide();
    this.scene.scene.restart();
  }

  private quitToMenu(): void {
    this.hide();
    this.scene.physics.resume();
    SaveManager.stopAutoSave();
    EventBus.clear();
    this.scene.scene.start('BootScene');
  }

  private toggleTutorial(): void {
    this.tutorialEnabled = !this.tutorialEnabled;
    this.updateTutorialStatus();
    // Persist tutorial preference
    SaveManager.updateSettings({ tutorialMode: this.tutorialEnabled });
  }

  private updateTutorialStatus(): void {
    this.tutorialStatusText.setText(this.tutorialEnabled ? '[ON]' : '[OFF]');
    this.tutorialStatusText.setColor(this.tutorialEnabled ? '#00ff88' : '#ff4444');
  }

  destroy(): void {
    this.container.destroy();
  }
}
