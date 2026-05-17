import Phaser from 'phaser';
import { shopApi, playerApi } from '../api/client.js';

export class ShopScene extends Phaser.Scene {
  private items: any[] = [];
  private playerGp: number = 0;
  private statusText!: Phaser.GameObjects.Text;
  private gpText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'ShopScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor('#1a1a2e');

    this.add.text(450, 30, 'Harvest Haven Shop', {
      fontSize: '28px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5);

    const closeBtn = this.add.text(830, 20, 'Close [X]', {
      fontSize: '14px', color: '#ff6b6b', fontFamily: 'Arial', fontStyle: 'bold',
    }).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.closeShop());

    this.statusText = this.add.text(450, 65, '', {
      fontSize: '14px', color: '#7cfc00', fontFamily: 'Arial',
    }).setOrigin(0.5);

    this.items = [];
    this.createItemGrid();
  }

  async refreshData() {
    try {
      const player = await playerApi.get();
      this.playerGp = player.gp;
      if (this.gpText) this.gpText.setText(`GP: ${this.playerGp}`);
      this.items = await shopApi.getItems();
    } catch {
      this.statusText.setText('Failed to load shop');
    }
  }

  private async createItemGrid() {
    await this.refreshData();
    this.removeAllItems();

    if (this.gpText) this.gpText.destroy();
    this.gpText = this.add.text(50, 65, `GP: ${this.playerGp}`, {
      fontSize: '16px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold',
    });

    const startX = 60;
    const startY = 100;
    const cardW = 180;
    const cardH = 240;
    const gap = 15;
    const perRow = 4;

    this.items.forEach((item, i) => {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      const x = startX + col * (cardW + gap);
      const y = startY + row * (cardH + gap);

      // Card Background
      const card = this.add.graphics();
      card.fillStyle(0x2d2d44, 1);
      card.fillRoundedRect(x, y, cardW, cardH, 8);
      card.lineStyle(2, 0x4a90d9, 0.5);
      card.strokeRoundedRect(x, y, cardW, cardH, 8);

      // Card Title
      this.add.text(x + cardW / 2, y + 16, item.name, {
        fontSize: '15px', color: '#fff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);

      // Display Icon based on type
      let iconKey = '';
      if (item.type === 'seed') {
        iconKey = `crop_${item.name}`;
      } else {
        iconKey = item.id.replace('-', '_');
      }

      if (iconKey) {
        const icon = this.add.image(x + cardW / 2, y + 56, iconKey).setScale(1.2);
        // Special centering scaling for animal sprites
        if (item.type === 'animal') {
          icon.setScale(0.7);
        }
      }

      // Description
      this.add.text(x + cardW / 2, y + 105, item.description, {
        fontSize: '10px', color: '#aaa', fontFamily: 'Arial',
        wordWrap: { width: cardW - 20 }, align: 'center',
      }).setOrigin(0.5);

      // Cost
      this.add.text(x + cardW / 2, y + 145, `Cost: ${item.buyPrice} GP`, {
        fontSize: '13px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold'
      }).setOrigin(0.5);

      // Sell Price (only display for seed / crops)
      if (item.sellPrice > 0) {
        this.add.text(x + cardW / 2, y + 165, `Sell: ${item.sellPrice} GP`, {
          fontSize: '11px', color: '#4fc3f7', fontFamily: 'Arial',
        }).setOrigin(0.5);
      }

      // Buy Button
      const btnLabel = item.type === 'seed' ? 'Buy Seed' : item.type === 'fertilizer' ? 'Buy Fert' : 'Buy Animal';
      const buyBtn = this.add.image(x + cardW / 2, y + 200, 'btn_green').setInteractive({ useHandCursor: true }).setDisplaySize(120, 30);
      
      const btnTxt = this.add.text(x + cardW / 2, y + 200, btnLabel, {
        fontSize: '11px', color: '#fff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);

      buyBtn.on('pointerover', () => buyBtn.setAlpha(0.85));
      buyBtn.on('pointerout', () => buyBtn.setAlpha(1.0));
      buyBtn.on('pointerdown', () => this.buyItem(item.id));
    });
  }

  private removeAllItems() {
    const toKill: Phaser.GameObjects.GameObject[] = [];
    this.children.each((child) => {
      if (child !== this.statusText && child !== this.gpText) {
        toKill.push(child);
      }
    });
    toKill.forEach((c) => c.destroy());
  }

  private async buyItem(itemId: string) {
    try {
      const res = await shopApi.buy(itemId, 1);
      this.statusText.setColor('#7cfc00');
      this.statusText.setText(`Purchased! (Cost: ${res.cost} GP)`);
      
      // Emit shop purchase event or play custom pop sound feedback
      this.cameras.main.flash(200, 0, 255, 0, 0.1);

      await this.refreshData();
      if (this.gpText) this.gpText.setText(`GP: ${this.playerGp}`);
    } catch (err: any) {
      this.statusText.setColor('#ff6b6b');
      this.statusText.setText(err.message || 'Purchase failed');
    }
  }

  private closeShop() {
    // Refresh main game scene data when closing shop
    const mainScene = this.scene.get('GameScene') as any;
    if (mainScene && mainScene.refreshFarm) {
      mainScene.refreshFarm();
      mainScene.refreshAnimals();
    }
    this.scene.stop();
  }
}
