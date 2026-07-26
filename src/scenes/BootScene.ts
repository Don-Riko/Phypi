import Phaser from 'phaser';
import { SaveManager } from '../systems/SaveManager';

/**
 * BootScene - Title screen with arrow-key selector menu.
 *
 * Controls:
 * - Up/Down arrows: navigate menu
 * - Enter: select current option
 * - Mouse click: also works (parallel)
 */
export class BootScene extends Phaser.Scene {
  private menuItems: Array<{ text: Phaser.GameObjects.Text; action: () => void }> = [];
  private selectedIndex: number = 0;
  private selector!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.menuItems = [];
    this.selectedIndex = 0;

    // Title
    this.add.text(width / 2, height / 2 - 120, 'PHY-P1', {
      fontFamily: 'monospace', fontSize: '56px', color: '#00ff88',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 68, 'Dream Protocol', {
      fontFamily: 'monospace', fontSize: '18px', color: '#8844ff',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 42, 'Demo v1.0', {
      fontFamily: 'monospace', fontSize: '10px', color: '#666688',
    }).setOrigin(0.5);

    // Build menu items
    let menuY = height / 2 + 10;
    const menuX = width / 2;

    // Continue option (only if checkpoint exists)
    const checkpointState = SaveManager.getCheckpointState();
    if (checkpointState) {
      const levelName = checkpointState.levelId === 'magic_hill' ? 'The Wizard Hill' : checkpointState.levelId;
      this.addMenuItem(menuX, menuY, `Continue: ${levelName}`, () => this.continueGame());
      menuY += 30;
    }

    // New Game
    this.addMenuItem(menuX, menuY, 'New Game: The Wizard Hill', () => this.startNewGame());
    menuY += 30;

    // Sandbox
    this.addMenuItem(menuX, menuY, 'Sandbox (Test Level)', () => this.startSandbox());

    // Selector arrow
    this.selector = this.add.text(0, 0, '▶', {
      fontFamily: 'monospace', fontSize: '14px', color: '#00ff88',
    }).setOrigin(0.5);

    this.updateSelector();

    // Robot placeholder
    const robot = this.add.graphics();
    robot.fillStyle(0x4a4a6a, 1);
    robot.fillRect(width / 2 - 16, height / 2 + 130, 32, 32);
    robot.fillStyle(0x000000, 1);
    robot.fillRect(width / 2 - 12, height / 2 + 134, 24, 16);
    robot.fillStyle(0xffffff, 1);
    robot.fillRect(width / 2 - 7, height / 2 + 139, 5, 5);
    robot.fillRect(width / 2 + 2, height / 2 + 139, 5, 5);

    // Footer
    this.add.text(width / 2, height - 30, 'Mathematics becomes a superpower', {
      fontFamily: 'monospace', fontSize: '9px', color: '#444466',
    }).setOrigin(0.5);

    // Keyboard navigation
    this.input.keyboard?.on('keydown-UP', () => this.moveSelection(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.moveSelection(1));
    this.input.keyboard?.on('keydown-W', () => this.moveSelection(-1));
    this.input.keyboard?.on('keydown-S', () => this.moveSelection(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.confirmSelection());
    this.input.keyboard?.on('keydown-SPACE', () => this.confirmSelection());
  }

  private addMenuItem(x: number, y: number, label: string, action: () => void): void {
    const text = this.add.text(x, y, label, {
      fontFamily: 'monospace', fontSize: '13px', color: '#888899',
    }).setOrigin(0.5).setInteractive();

    // Mouse interactions (parallel to keyboard)
    text.on('pointerover', () => {
      this.selectedIndex = this.menuItems.findIndex(item => item.text === text);
      this.updateSelector();
    });
    text.on('pointerdown', () => action());

    this.menuItems.push({ text, action });
  }

  private moveSelection(direction: number): void {
    this.selectedIndex = Phaser.Math.Wrap(
      this.selectedIndex + direction, 0, this.menuItems.length
    );
    this.updateSelector();
  }

  private confirmSelection(): void {
    if (this.menuItems[this.selectedIndex]) {
      this.menuItems[this.selectedIndex].action();
    }
  }

  private updateSelector(): void {
    // Reset all colors
    for (let i = 0; i < this.menuItems.length; i++) {
      this.menuItems[i].text.setColor(i === this.selectedIndex ? '#00ff88' : '#888899');
    }

    // Position arrow selector
    const selected = this.menuItems[this.selectedIndex];
    if (selected) {
      const bounds = selected.text.getBounds();
      this.selector.setPosition(bounds.left - 16, selected.text.y);
    }
  }

  private continueGame(): void {
    this.scene.start('PreloadScene', { nextScene: 'MagicHillScene', continueFromCheckpoint: true });
  }

  private startNewGame(): void {
    SaveManager.clearCheckpointState();
    this.scene.start('PreloadScene', { nextScene: 'MagicHillScene' });
  }

  private startSandbox(): void {
    this.scene.start('PreloadScene', { nextScene: 'GameScene' });
  }
}
