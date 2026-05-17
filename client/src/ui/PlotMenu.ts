import Phaser from 'phaser';

export interface PlotAction {
  label: string;
  callback: () => void;
}

export class PlotMenu {
  private container: Phaser.GameObjects.Container | null = null;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  show(x: number, y: number, actions: PlotAction[]) {
    this.destroy();

    const menuW = 140;
    const menuH = actions.length * 36 + 10;
    const mx = Math.min(x, 800 - menuW);
    const my = Math.min(y, 500 - menuH);

    this.container = this.scene.add.container(0, 0);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x2d2d44, 0.95);
    bg.fillRoundedRect(mx, my, menuW, menuH, 6);
    bg.lineStyle(2, 0x4a90d9, 0.5);
    bg.strokeRoundedRect(mx, my, menuW, menuH, 6);
    this.container.add(bg);

    actions.forEach((action, i) => {
      const ay = my + 5 + i * 36;
      const txt = this.scene.add.text(mx + menuW / 2, ay + 14, action.label, {
        fontSize: '13px', color: '#fff', fontFamily: 'Arial',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      txt.on('pointerdown', () => {
        action.callback();
        this.destroy();
      });

      txt.on('pointerover', () => txt.setColor('#FFD700'));
      txt.on('pointerout', () => txt.setColor('#fff'));

      this.container!.add(txt);
    });
  }

  destroy() {
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }
}
