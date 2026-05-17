import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    this.generateTextures();
    this.scene.start('LoginScene');
  }

  generateTextures() {
    const ts = 64;

    // Plots
    this.createRect('empty_plot', ts, ts, 0x8B7355);
    this.createRect('tilled_plot', ts, ts, 0x6B4226);
    this.createRect('seeded_plot', ts, ts, 0x6B4226, 0x553311);
    this.createRect('withered_plot', ts, ts, 0x4A4A4A);
    this.createRect('fertile_plot', ts, ts, 0x4E2A12, 0x8B5A2B); // Darker compost soil
    this.createRichPlot('rich_plot', ts); // Deep chocolate soil with gold sparkles

    // Generic Crop fallbacks
    this.createCircle('seed_crop', 6, 0x8B4513);
    this.createCircle('sprout_crop', 10, 0x7CFC00);
    this.createCircle('young_crop', 14, 0x32CD32);
    this.createCircle('mature_crop', 18, 0x228B22);
    this.createCircle('ready_crop', 22, 0xFFD700, 0xFFA500);

    // Weather particles
    this.createCircle('water_drop', 5, 0x4fc3f7, 0x2196F3);
    this.createCircle('energy_icon', 7, 0xFFEB3B);
    this.createLeafTexture('leaf_particle');

    // Fertilizers
    this.createFertilizerTexture('fertilizer_basic', 0x8B7355, 0x4CAF50); // Basic green stripe
    this.createFertilizerTexture('fertilizer_super', 0xDDDDDD, 0xFFD700); // Silver bag with gold star

    // Buttons
    this.createRect('btn', 140, 40, 0x4a90d9);
    this.createRect('btn_hover', 140, 40, 0x5ba0e9);
    this.createRect('btn_small', 100, 32, 0x4a90d9);
    this.createRect('btn_green', 100, 32, 0x4CAF50);
    this.createRect('btn_red', 100, 32, 0xf44336);
    this.createRect('btn_gold', 100, 32, 0xFF8F00);
    this.createRect('panel', 400, 300, 0x2d2d44, 0x1a1a2e);
    this.createRect('panel_small', 280, 200, 0x2d2d44, 0x1a1a2e);
    this.createRect('panel_wide', 560, 380, 0x2d2d44, 0x1a1a2e);
    this.createRect('panel_tall', 340, 440, 0x2d2d44, 0x1a1a2e);
    this.createRect('panel_full', 840, 560, 0x2d2d44, 0x1a1a2e);

    // Animals
    this.createChickenTexture('animal_chicken');
    this.createCowTexture('animal_cow');
    this.createEggTexture('icon_egg');
    this.createMilkTexture('icon_milk');

    this.generateIcons();
    this.generateCropStageTextures();
  }

  private generateIcons() {
    this.createIconCoin('icon_shop', 18, 0xFFD700, 0xFFA000, 0x8B6914);
    this.createIconInventory('icon_inventory', 18, 0x8B4513, 0xA0522D);
    this.createIconTools('icon_tools', 18, 0xAAAAAA, 0x888888);
    this.createIconFlag('icon_quests', 18, 0x4fc3f7, 0x2196F3);
    this.createIconArrow('icon_expand', 18, 0x4CAF50, 0x388E3C);
    this.createIconStar('icon_achievements', 18, 0xFFD700, 0xFFA000);
    this.createIconPower('icon_logout', 18, 0xf44336, 0xd32f2f);
    this.generateCropIcons();
  }

  private generateCropIcons() {
    // These are simple circles used as GUI icons in the plant action menu and cards
    this.createCircle('crop_Carrot', 7, 0xFF8C00, 0xCC7000);
    this.createCircle('crop_Corn', 7, 0xFFD700, 0xDAA520);
    this.createCircle('crop_Tomato', 7, 0xDC143C, 0xB22222);
    this.createCircle('crop_Rice', 7, 0xF5F5DC, 0xD2B48C);
    this.createCircle('crop_Strawberry', 7, 0xFF1493, 0xC71585);
    this.createCircle('crop_Pumpkin', 7, 0xFF6600, 0xCC5500);
    this.createCircle('crop_Watermelon', 7, 0x2E8B57, 0x228B22);
  }

  private generateCropStageTextures() {
    const crops = ['Carrot', 'Corn', 'Tomato', 'Rice', 'Strawberry', 'Pumpkin', 'Watermelon'];
    const stages = ['seeded', 'sprout', 'young', 'mature', 'ready'];
    
    crops.forEach((crop) => {
      stages.forEach((stage) => {
        const key = `${crop}_${stage}`;
        let r = 16;
        if (crop === 'Pumpkin') r = 20;
        if (crop === 'Watermelon') r = 22;
        if (crop === 'Strawberry') r = 14;

        const d = r * 2 + 12;
        const g = this.add.graphics();
        const cx = d / 2;
        const cy = d / 2;

        if (stage === 'seeded') {
          g.fillStyle(0x8B4513, 1);
          g.fillCircle(cx, cy, 4);
          g.lineStyle(1.5, 0x553311, 1);
          g.strokeCircle(cx, cy, 4);
        } else if (stage === 'sprout') {
          g.fillStyle(0x7CFC00, 1);
          g.fillTriangle(cx, cy + 2, cx - 5, cy - 6, cx, cy - 2);
          g.fillTriangle(cx, cy + 2, cx + 5, cy - 6, cx, cy - 2);
        } else if (stage === 'young') {
          g.fillStyle(0x32CD32, 1);
          g.fillRect(cx - 2, cy - 2, 4, 10);
          g.fillCircle(cx - 5, cy - 2, 4);
          g.fillCircle(cx + 5, cy - 2, 4);
          g.fillStyle(0x7CFC00, 1);
          g.fillCircle(cx, cy - 5, 4);
        } else {
          // Mature or Ready
          const isReady = stage === 'ready';
          const size = isReady ? r + 2 : r;

          if (crop === 'Carrot') {
            // Carrot body (orange cone pointing down)
            g.fillStyle(0xFF8C00, 1);
            g.fillTriangle(cx - size * 0.5, cy - size * 0.3, cx + size * 0.5, cy - size * 0.3, cx, cy + size * 0.9);
            // Green foliage
            g.fillStyle(0x228B22, 1);
            g.fillCircle(cx - 3, cy - size * 0.4, size * 0.3);
            g.fillCircle(cx + 3, cy - size * 0.4, size * 0.3);
            g.fillCircle(cx, cy - size * 0.6, size * 0.35);
          } else if (crop === 'Corn') {
            // Yellow ear of corn
            g.fillStyle(0xFFD700, 1);
            g.fillEllipse(cx, cy + 2, size * 0.45, size * 0.7);
            // Green husks
            g.fillStyle(0x228B22, 1);
            g.fillTriangle(cx - size * 0.5, cy + size * 0.5, cx - size * 0.1, cy + size * 0.8, cx - size * 0.3, cy - size * 0.2);
            g.fillTriangle(cx + size * 0.5, cy + size * 0.5, cx + size * 0.1, cy + size * 0.8, cx + size * 0.3, cy - size * 0.2);
          } else if (crop === 'Tomato') {
            // Red round bulb
            g.fillStyle(0xDC143C, 1);
            g.fillCircle(cx, cy + 2, size * 0.8);
            // Stem
            g.fillStyle(0x8B4513, 1);
            g.fillRect(cx - 2, cy - size * 0.9, 4, size * 0.4);
            // Leaf star
            g.fillStyle(0x228B22, 1);
            g.fillCircle(cx, cy - size * 0.6, size * 0.3);
          } else if (crop === 'Rice') {
            // Golden sheafs
            g.lineStyle(2.5, 0xDAA520, 1);
            g.beginPath();
            g.moveTo(cx - 4, cy + size * 0.7);
            g.quadraticCurveTo(cx - size * 0.5, cy - size * 0.2, cx - size * 0.3, cy - size * 0.7);
            g.moveTo(cx + 4, cy + size * 0.7);
            g.quadraticCurveTo(cx + size * 0.5, cy - size * 0.2, cx + size * 0.3, cy - size * 0.7);
            g.strokePath();
            // Rice grains
            g.fillStyle(0xFFD700, 1);
            g.fillCircle(cx - size * 0.4, cy - size * 0.3, 3);
            g.fillCircle(cx + size * 0.4, cy - size * 0.3, 3);
            g.fillCircle(cx - size * 0.25, cy - size * 0.6, 2.5);
            g.fillCircle(cx + size * 0.25, cy - size * 0.6, 2.5);
          } else if (crop === 'Strawberry') {
            // Red heart
            g.fillStyle(0xFF1493, 1);
            g.fillTriangle(cx - size * 0.7, cy - size * 0.2, cx + size * 0.7, cy - size * 0.2, cx, cy + size * 0.8);
            g.fillCircle(cx - size * 0.35, cy - size * 0.25, size * 0.38);
            g.fillCircle(cx + size * 0.35, cy - size * 0.25, size * 0.38);
            // Seeds (white dots)
            g.fillStyle(0xFFFFFF, 1);
            g.fillRect(cx - 3, cy, 1.5, 1.5);
            g.fillRect(cx + 3, cy, 1.5, 1.5);
            g.fillRect(cx, cy + size * 0.3, 1.5, 1.5);
            // Leaves on top
            g.fillStyle(0x228B22, 1);
            g.fillTriangle(cx - size * 0.5, cy - size * 0.5, cx + size * 0.5, cy - size * 0.5, cx, cy - size * 0.3);
          } else if (crop === 'Pumpkin') {
            // Orange bulb
            g.fillStyle(0xFF6600, 1);
            g.fillCircle(cx, cy + 2, size * 0.85);
            // Segments
            g.lineStyle(1.5, 0xCC5500, 0.75);
            g.strokeEllipse(cx, cy + 2, size * 0.5, size * 0.85);
            g.strokeEllipse(cx, cy + 2, size * 0.25, size * 0.85);
            // Stem
            g.fillStyle(0x553311, 1);
            g.fillRect(cx - 3, cy - size * 0.9, 6, size * 0.35);
          } else if (crop === 'Watermelon') {
            // Striped oval
            g.fillStyle(0x2E8B57, 1);
            g.fillEllipse(cx, cy + 1, size * 0.9, size * 0.7);
            // Dark green stripes
            g.lineStyle(2, 0x1E5B37, 1);
            g.beginPath();
            g.arc(cx - size * 0.3, cy + 1, size * 0.4, -Math.PI*0.4, Math.PI*0.4, false);
            g.strokePath();
            g.beginPath();
            g.arc(cx + size * 0.3, cy + 1, size * 0.4, Math.PI*0.6, -Math.PI*0.6, false);
            g.strokePath();
          }

          if (isReady) {
            // Golden glowing border or sparkles
            g.lineStyle(2, 0xFFD700, 0.95);
            g.strokeCircle(cx, cy, d / 2 - 2);

            // Draw mini sparkles
            g.fillStyle(0xFFFFFF, 1);
            g.fillRect(cx - size - 2, cy - 4, 3, 3);
            g.fillRect(cx + size + 1, cy + 4, 3, 3);
            g.fillRect(cx - 2, cy - size - 2, 3, 3);
          }
        }

        g.generateTexture(key, d, d);
        g.destroy();
      });
    });
  }

  private createRichPlot(key: string, ts: number) {
    const g = this.add.graphics();
    g.fillStyle(0x4A2F1D, 1);
    g.fillRoundedRect(0, 0, ts, ts, 6);
    g.lineStyle(2, 0xFFD700, 0.85);
    g.strokeRoundedRect(0, 0, ts, ts, 6);
    
    // Draw golden glints
    g.fillStyle(0xFFD700, 1);
    g.fillRect(12, 12, 3, 3);
    g.fillRect(ts - 15, 18, 3, 3);
    g.fillRect(20, ts - 15, 3, 3);
    g.fillRect(ts - 22, ts - 20, 3, 3);
    g.fillRect(ts / 2 - 2, ts / 2 - 2, 3, 3);

    g.generateTexture(key, ts, ts);
    g.destroy();
  }

  private createLeafTexture(key: string) {
    const g = this.add.graphics();
    g.fillStyle(0x8bc34a, 0.95);
    g.fillEllipse(8, 8, 8, 4);
    g.fillStyle(0x7cb342, 1);
    g.fillRect(4, 7, 8, 2);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createFertilizerTexture(key: string, bagColor: number, stripeColor: number) {
    const g = this.add.graphics();
    // Bag body
    g.fillStyle(bagColor, 1);
    g.fillRoundedRect(4, 8, 24, 20, 4);
    g.lineStyle(1.5, 0x444444, 0.8);
    g.strokeRoundedRect(4, 8, 24, 20, 4);
    // Draw bag tie/rim
    g.fillRect(8, 5, 16, 3);
    // Stripe
    g.fillStyle(stripeColor, 1);
    g.fillRect(4, 15, 24, 6);
    
    g.generateTexture(key, 32, 32);
    g.destroy();
  }

  private createChickenTexture(key: string) {
    const g = this.add.graphics();
    // Body (cute white circle)
    g.fillStyle(0xFFFFFF, 1);
    g.fillCircle(20, 22, 13);
    g.lineStyle(1.5, 0xCCCCCC, 0.8);
    g.strokeCircle(20, 22, 13);
    
    // Comb (red)
    g.fillStyle(0xf44336, 1);
    g.fillCircle(20, 7, 4);
    g.fillCircle(17, 8, 3.5);
    
    // Beak (yellow)
    g.fillStyle(0xFFC107, 1);
    g.fillTriangle(30, 18, 30, 24, 36, 21);
    
    // Eye (black)
    g.fillStyle(0x000000, 1);
    g.fillCircle(24, 17, 2);

    // Legs
    g.lineStyle(2.5, 0xFFC107, 1);
    g.lineBetween(16, 33, 16, 38);
    g.lineBetween(24, 33, 24, 38);
    
    g.generateTexture(key, 40, 40);
    g.destroy();
  }

  private createCowTexture(key: string) {
    const g = this.add.graphics();
    // Cow body (oval)
    g.fillStyle(0xFFFFFF, 1);
    g.fillEllipse(28, 24, 22, 15);
    g.lineStyle(1.5, 0xDDDDDD, 0.8);
    g.strokeEllipse(28, 24, 22, 15);

    // Cow head
    g.fillCircle(45, 18, 10);
    g.strokeCircle(45, 18, 10);

    // Cow spots (black)
    g.fillStyle(0x222222, 1);
    g.fillCircle(18, 20, 6);
    g.fillCircle(32, 28, 7);
    g.fillCircle(24, 15, 5);
    g.fillCircle(45, 14, 3.5);

    // Eyes
    g.fillStyle(0x000000, 1);
    g.fillCircle(48, 17, 2);

    // Snout
    g.fillStyle(0xFFC0CB, 1);
    g.fillEllipse(48, 23, 5, 4);

    // Legs
    g.fillStyle(0x222222, 1);
    g.fillRect(16, 36, 4, 8);
    g.fillRect(24, 37, 4, 8);
    g.fillRect(34, 37, 4, 8);
    g.fillRect(40, 36, 4, 8);

    g.generateTexture(key, 58, 48);
    g.destroy();
  }

  private createEggTexture(key: string) {
    const g = this.add.graphics();
    g.fillStyle(0xFFFFFF, 1);
    g.fillEllipse(12, 12, 8, 11);
    g.lineStyle(1.5, 0xDDDDDD, 1);
    g.strokeEllipse(12, 12, 8, 11);
    g.generateTexture(key, 24, 24);
    g.destroy();
  }

  private createMilkTexture(key: string) {
    const g = this.add.graphics();
    // Glass bottle shape
    g.fillStyle(0xFFFFFF, 1);
    g.fillRoundedRect(5, 8, 14, 14, 3); // base
    g.fillRect(8, 2, 8, 7); // neck
    g.lineStyle(1.5, 0x2196F3, 0.95);
    g.strokeRoundedRect(5, 8, 14, 14, 3);
    g.strokeRect(8, 2, 8, 7);
    // Collar stripe (blue)
    g.fillStyle(0x2196F3, 1);
    g.fillRect(8, 6, 8, 3);

    g.generateTexture(key, 24, 24);
    g.destroy();
  }

  private createIconCoin(key: string, s: number, outer: number, inner: number, stroke: number) {
    const g = this.add.graphics();
    g.fillStyle(outer, 1);
    g.fillCircle(s / 2, s / 2, s / 2 - 1);
    g.lineStyle(1, stroke, 1);
    g.strokeCircle(s / 2, s / 2, s / 2 - 1);
    g.fillStyle(inner, 1);
    g.fillCircle(s / 2, s / 2, s / 4);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createIconInventory(key: string, s: number, body: number, rim: number) {
    const g = this.add.graphics();
    g.fillStyle(body, 1);
    g.fillRoundedRect(1, 5, s - 2, s - 6, 2);
    g.fillStyle(rim, 1);
    g.fillRoundedRect(4, 2, s - 8, 4, 2);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createIconTools(key: string, s: number, light: number, dark: number) {
    const g = this.add.graphics();
    g.lineStyle(3, dark, 1);
    g.beginPath();
    g.moveTo(s * 0.25, s * 0.75);
    g.lineTo(s * 0.75, s * 0.2);
    g.strokePath();
    g.lineStyle(2, light, 1);
    g.beginPath();
    g.moveTo(s * 0.5, s * 0.28);
    g.lineTo(s * 0.78, s * 0.55);
    g.strokePath();
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createIconFlag(key: string, s: number, flag: number, pole: number) {
    const g = this.add.graphics();
    g.lineStyle(2, pole, 1);
    g.beginPath();
    g.moveTo(s * 0.3, s * 0.15);
    g.lineTo(s * 0.3, s * 0.85);
    g.strokePath();
    g.fillStyle(flag, 1);
    g.fillTriangle(s * 0.3, s * 0.15, s * 0.85, s * 0.35, s * 0.3, s * 0.5);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createIconArrow(key: string, s: number, fill: number, stroke: number) {
    const g = this.add.graphics();
    g.fillStyle(fill, 1);
    g.fillTriangle(s / 2, s * 0.1, s * 0.85, s * 0.5, s * 0.15, s * 0.5);
    g.fillRect(s * 0.4, s * 0.4, s * 0.2, s * 0.5);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createIconStar(key: string, s: number, fill: number, stroke: number) {
    const cx = s / 2;
    const cy = s / 2;
    const outerR = s / 2 - 1;
    const innerR = outerR * 0.4;
    const points: number[] = [];
    for (let i = 0; i < 5; i++) {
      const outerA = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const innerA = outerA + Math.PI / 5;
      points.push(cx + outerR * Math.cos(outerA));
      points.push(cy + outerR * Math.sin(outerA));
      points.push(cx + innerR * Math.cos(innerA));
      points.push(cy + innerR * Math.sin(innerA));
    }
    const g = this.add.graphics();
    g.fillStyle(fill, 1);
    g.fillPoints(points.map((v, i) => new Phaser.Geom.Point(points[i * 2], points[i * 2 + 1])), true);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createIconPower(key: string, s: number, fill: number, stroke: number) {
    const g = this.add.graphics();
    g.lineStyle(2.5, fill, 1);
    g.beginPath();
    g.arc(s / 2, s / 2 + 1, s / 2 - 2.5, -Math.PI * 0.75, Math.PI * 0.75, false);
    g.strokePath();
    g.fillStyle(fill, 1);
    g.fillRect(s / 2 - 1.5, s * 0.2, 3, s * 0.35);
    g.generateTexture(key, s, s);
    g.destroy();
  }

  private createRect(key: string, w: number, h: number, color: number, stroke?: number) {
    const g = this.add.graphics();
    g.fillStyle(color, 1);
    g.fillRoundedRect(0, 0, w, h, 6);
    if (stroke) {
      g.lineStyle(2, stroke, 0.5);
      g.strokeRoundedRect(0, 0, w, h, 6);
    }
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createCircle(key: string, r: number, fill: number, stroke?: number) {
    const d = r * 2 + 4;
    const g = this.add.graphics();
    g.fillStyle(fill, 1);
    g.fillCircle(d / 2, d / 2, r);
    if (stroke) {
      g.lineStyle(2, stroke, 0.8);
      g.strokeCircle(d / 2, d / 2, r);
    }
    g.generateTexture(key, d, d);
    g.destroy();
  }
}
