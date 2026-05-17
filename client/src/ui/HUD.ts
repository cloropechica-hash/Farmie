import Phaser from 'phaser';

export interface HUDData {
  gp: number;
  energy: number;
  maxEnergy: number;
  level: number;
  currentExp: number;
  expForNext: number;
  username: string;
}

export class HUD {
  private scene: Phaser.Scene;
  private gpText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private energyBarFill!: Phaser.GameObjects.Graphics;
  private energyText!: Phaser.GameObjects.Text;
  private expBarFill!: Phaser.GameObjects.Graphics;
  private expText!: Phaser.GameObjects.Text;
  private container!: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.create();
  }

  private create() {
    this.container = this.scene.add.graphics();
    this.container.fillStyle(0x2d2d44, 0.85);
    this.container.fillRoundedRect(10, 10, 880, 64, 8);

    this.gpText = this.scene.add.text(16, 14, '', { fontSize: '15px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold' });
    this.levelText = this.scene.add.text(16, 38, '', { fontSize: '13px', color: '#fff', fontFamily: 'Arial' });

    this.scene.add.text(186, 14, 'ENERGY', { fontSize: '10px', color: '#aaa', fontFamily: 'Arial' });
    this.energyBarFill = this.scene.add.graphics();
    this.energyText = this.scene.add.text(186, 42, '', { fontSize: '10px', color: '#fff', fontFamily: 'Arial' });

    this.scene.add.text(436, 14, 'EXP', { fontSize: '10px', color: '#aaa', fontFamily: 'Arial' });
    this.expBarFill = this.scene.add.graphics();
    this.expText = this.scene.add.text(436, 42, '', { fontSize: '10px', color: '#fff', fontFamily: 'Arial' });
  }

  update(data: HUDData) {
    this.gpText.setText(`GP: ${data.gp}`);
    this.levelText.setText(`Lv.${data.level}  ${data.username}`);

    const eBarX = 186;
    const eBarY = 28;
    const eBarW = 130;
    const eBarH = 12;
    this.energyBarFill.clear();
    this.energyBarFill.fillStyle(0x333, 0.8);
    this.energyBarFill.fillRoundedRect(eBarX, eBarY, eBarW, eBarH, 4);

    const ePct = data.maxEnergy > 0 ? data.energy / data.maxEnergy : 0;
    const eColor = ePct > 0.5 ? 0x4fc3f7 : ePct > 0.25 ? 0xFFA726 : 0xf44336;
    this.energyBarFill.fillStyle(eColor, 1);
    this.energyBarFill.fillRoundedRect(eBarX, eBarY, Math.max(eBarW * ePct, 0), eBarH, 4);
    this.energyText.setText(`${data.energy}/${data.maxEnergy}`);

    const xBarX = 436;
    const xBarY = 28;
    const xBarW = 130;
    const xBarH = 12;
    this.expBarFill.clear();
    this.expBarFill.fillStyle(0x333, 0.8);
    this.expBarFill.fillRoundedRect(xBarX, xBarY, xBarW, xBarH, 4);

    const xPct = data.expForNext > 0 ? data.currentExp / data.expForNext : 0;
    this.expBarFill.fillStyle(0x7cfc00, 1);
    this.expBarFill.fillRoundedRect(xBarX, xBarY, Math.max(xBarW * xPct, 0), xBarH, 4);
    this.expText.setText(`${data.currentExp}/${data.expForNext}`);
  }

  destroy() {
    this.container.destroy();
    this.gpText.destroy();
    this.levelText.destroy();
    this.energyBarFill.destroy();
    this.energyText.destroy();
    this.expBarFill.destroy();
    this.expText.destroy();
  }
}
