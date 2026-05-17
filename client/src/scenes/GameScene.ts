import Phaser from 'phaser';
import { playerApi, farmApi, shopApi, inventoryApi, toolsApi, questApi, achievementApi, animalsApi } from '../api/client.js';
import { getToken, setToken } from '../api/client.js';

const TILE_SIZE = 64;
const GRID_OFFSET_X = 80;
const GRID_OFFSET_Y = 100;

interface PlotData {
  id: number; x: number; y: number; state: string;
  crop_type: string | null; planted_at: string | null;
  water_count: number; fertilizer: number; soil_type: string;
  growTimeMinutes: number;
}

interface PlayerData {
  id: number; username: string; level: number; exp: number;
  gp: number; energy: number; max_energy: number;
  currentExp: number; expForNext: number;
  tools: any[]; offlineEarnings: any; expansion_level: number;
}

export class GameScene extends Phaser.Scene {
  private player!: PlayerData;
  private plots: PlotData[] = [];
  private gridCols = 6;
  private gridRows = 6;
  private plotBgs: Phaser.GameObjects.Image[] = [];
  private plotCrops: Phaser.GameObjects.Image[] = [];
  private plotTexts: Phaser.GameObjects.Text[] = [];
  private plotTimers: Phaser.GameObjects.Text[] = [];
  private plotWaterIcons: Phaser.GameObjects.Image[] = [];

  private gpText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private energyBarFill!: Phaser.GameObjects.Graphics;
  private energyText!: Phaser.GameObjects.Text;
  private expBarFill!: Phaser.GameObjects.Graphics;
  private expText!: Phaser.GameObjects.Text;
  private questNotif!: Phaser.GameObjects.Text;

  private actionMenu: Phaser.GameObjects.Container | null = null;
  private overlayBg: Phaser.GameObjects.Graphics | null = null;
  private overlayChildren: Phaser.GameObjects.GameObject[] = [];
  private refreshInterval!: number;
  
  // Game enhancements state
  private seedsOwned: Record<string, number> = {};
  private fertilizersOwned: Record<string, number> = {};
  private quests: any[] = [];
  
  private currentWeather: string = 'Sunny';
  private weatherText: Phaser.GameObjects.Text | null = null;
  private weatherEmitter: Phaser.GameObjects.Particles.ParticleEmitter | any = null;
  private lightningTimer: Phaser.Time.TimerEvent | null = null;
  
  private animalsGroup: Phaser.GameObjects.Group | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  async create() {
    if (!getToken()) { this.scene.start('LoginScene'); return; }

    this.actionMenu = null;
    this.overlayBg = null;
    this.overlayChildren = [];
    this.plotBgs = [];
    this.plotCrops = [];
    this.plotTexts = [];
    this.plotTimers = [];
    this.plotWaterIcons = [];
    this.seedsOwned = {};
    this.fertilizersOwned = {};
    this.currentWeather = 'Sunny';
    this.weatherText = null;
    this.weatherEmitter = null;
    this.lightningTimer = null;
    this.animalsGroup = null;

    const ok = await this.loadPlayerData();
    if (!ok) return;

    this.drawBackground();
    this.drawGrid();
    this.createHUD();
    this.createBottomMenu();
    await this.refreshFarm();
    await this.refreshAnimals();
    this.showOfflinePopup();

    this.refreshInterval = window.setInterval(async () => {
      const activeOk = await this.loadPlayerData();
      if (!activeOk) return;
      await this.refreshFarm();
      await this.refreshAnimals();
      this.updateHUD();
    }, 10000);

    this.events.on('shutdown', () => {
      clearInterval(this.refreshInterval);
      if (this.lightningTimer) this.lightningTimer.destroy();
      if (this.weatherEmitter) {
        this.weatherEmitter.stop();
        this.weatherEmitter.destroy();
      }
    });
  }

  update(_time: number, _delta: number) {
    this.updateCountdowns();
  }

  private async loadPlayerData(): Promise<boolean> {
    try {
      this.player = await playerApi.get();
      return true;
    } catch {
      setToken(null);
      this.scene.start('LoginScene');
      return false;
    }
  }

  private async refreshFarm() {
    try {
      const data = await farmApi.get();
      this.plots = data.plots;
      this.gridCols = data.gridCols;
      this.gridRows = data.gridRows;
      this.player.expansion_level = data.expansionLevel;
      
      this.refreshSeedsOwned();
      this.redrawGrid();
      this.displayPlots();
      this.updateHUD();
      
      if (data.weather) {
        this.updateWeather(data.weather);
      }
    } catch { /* */ }
  }

  private refreshSeedsOwned() {
    inventoryApi.get().then(inv => {
      this.seedsOwned = {};
      for (const s of inv.seeds) this.seedsOwned[s.item_name] = s.quantity;

      this.fertilizersOwned = {};
      for (const f of inv.all || []) {
        if (f.item_type === 'fertilizer') {
          this.fertilizersOwned[f.item_name] = f.quantity;
        }
      }
    }).catch(() => {});
  }

  private drawBackground() {
    this.cameras.main.setBackgroundColor('#4a7c4f');
    for (let x = 0; x < 14; x++) {
      for (let y = 0; y < 10; y++) {
        const shade = (x + y) % 2 === 0 ? 0x5a8c5f : 0x4a7c4f;
        this.add.rectangle(x * 64 + 32, y * 64 + 32, 64, 64, shade).setDepth(0);
      }
    }
  }

  private redrawGrid() {
    const totalSlots = this.gridCols * this.gridRows;
    while (this.plotBgs.length < totalSlots) {
      const idx = this.plotBgs.length;
      const row = Math.floor(idx / this.gridCols);
      const col = idx % this.gridCols;
      const x = GRID_OFFSET_X + col * TILE_SIZE;
      const y = GRID_OFFSET_Y + row * TILE_SIZE;
      const cx = x + TILE_SIZE / 2;
      const cy = y + TILE_SIZE / 2;

      const bg = this.add.image(cx, cy, 'empty_plot').setInteractive({ useHandCursor: true }).setDepth(1);
      bg.setData('idx', idx);
      bg.on('pointerdown', () => this.onPlotClick(idx));
      this.plotBgs.push(bg);

      this.plotCrops.push(this.add.image(cx, cy - 4, 'seed_crop').setVisible(false).setDepth(2));
      this.plotWaterIcons.push(this.add.image(cx + 20, cy - 24, 'water_drop').setVisible(false).setDepth(3).setScale(0.8));
      this.plotTimers.push(this.add.text(cx, cy - 26, '', { fontSize: '10px', color: '#fff', fontFamily: 'Arial', stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setDepth(3));
      this.plotTexts.push(this.add.text(cx, cy + TILE_SIZE / 2 - 10, '', { fontSize: '10px', color: '#fff', fontFamily: 'Arial', stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setDepth(3));
    }
    while (this.plotBgs.length > totalSlots) {
      this.plotBgs.pop()?.destroy();
      this.plotCrops.pop()?.destroy();
      this.plotWaterIcons.pop()?.destroy();
      this.plotTimers.pop()?.destroy();
      this.plotTexts.pop()?.destroy();
    }
  }

  private drawGrid() {
    this.redrawGrid();
  }

  private displayPlots() {
    for (let i = 0; i < this.plots.length && i < this.plotBgs.length; i++) {
      const plot = this.plots[i];
      const bg = this.plotBgs[i];
      const crop = this.plotCrops[i];
      const txt = this.plotTexts[i];
      const timer = this.plotTimers[i];
      const waterIcon = this.plotWaterIcons[i];

      // Custom Upgraded Soil Visuals
      let texKey = 'empty_plot';
      if (plot.state === 'withered') {
        texKey = 'withered_plot';
      } else {
        if (plot.soil_type === 'rich') texKey = 'rich_plot';
        else if (plot.soil_type === 'fertile') texKey = 'fertile_plot';
        else if (plot.state === 'tilled' || plot.state === 'seeded' || ['seeded', 'sprout', 'young', 'mature', 'ready'].includes(plot.state)) texKey = 'tilled_plot';
        else texKey = 'empty_plot';
      }
      bg.setTexture(texKey);
      bg.clearTint();

      const hasCrop = ['seeded', 'sprout', 'young', 'mature', 'ready'].includes(plot.state);
      if (hasCrop) {
        crop.setVisible(true);
        const cropType = plot.crop_type || 'Carrot';
        // Display beautiful crop stage custom textures
        crop.setTexture(`${cropType}_${plot.state}`);
      } else {
        crop.setVisible(false);
      }

      if (plot.state === 'ready') { txt.setText('READY!'); txt.setColor('#FFD700'); bg.setTint(0xffffaa); }
      else if (plot.state === 'withered') { txt.setText('WITHERED'); txt.setColor('#ff4444'); bg.setTint(0x666666); }
      else if (hasCrop) { txt.setText(plot.crop_type || ''); txt.setColor('#fff'); }
      else txt.setText('');

      if (hasCrop && plot.state !== 'ready' && plot.growTimeMinutes > 0) {
        const planted = new Date(plot.planted_at!).getTime();
        const elapsed = (Date.now() - planted) / 1000;
        const remaining = Math.max(0, plot.growTimeMinutes * 60 - elapsed);
        timer.setText(this.formatTime(remaining));
      } else timer.setText('');

      const cropData = plot.crop_type ? this.getCropByName(plot.crop_type) : null;
      if (cropData && plot.water_count < cropData.waterNeeded && hasCrop && plot.state !== 'ready') {
        waterIcon.setVisible(true);
        waterIcon.setTint(plot.water_count === 0 ? 0xff4444 : 0x4fc3f7);
      } else waterIcon.setVisible(false);
    }
  }

  private formatTime(s: number): string {
    if (s <= 0) return '';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
    if (m > 0) return `${m}m ${sec}s`;
    return `${sec}s`;
  }

  private getCropByName(name: string): { waterNeeded: number } | null {
    const data: Record<string, any> = { Carrot: { waterNeeded: 1 }, Corn: { waterNeeded: 2 }, Tomato: { waterNeeded: 2 }, Rice: { waterNeeded: 3 }, Strawberry: { waterNeeded: 3 }, Pumpkin: { waterNeeded: 4 }, Watermelon: { waterNeeded: 4 } };
    return data[name] || null;
  }

  private updateCountdowns() {
    for (let i = 0; i < this.plots.length && i < this.plotTimers.length; i++) {
      const plot = this.plots[i];
      const timer = this.plotTimers[i];
      if (!plot || !['seeded', 'sprout', 'young', 'mature'].includes(plot.state)) continue;
      if (plot.growTimeMinutes > 0) {
        const planted = new Date(plot.planted_at!).getTime();
        const elapsed = (Date.now() - planted) / 1000;
        const remaining = Math.max(0, plot.growTimeMinutes * 60 - elapsed);
        timer.setText(this.formatTime(remaining));
      }
    }
  }

  private createHUD() {
    const g = this.add.graphics();
    g.fillStyle(0x2d2d44, 0.85);
    g.fillRoundedRect(10, 10, 880, 72, 8);
    g.setDepth(5);

    this.gpText = this.add.text(16, 14, '', { fontSize: '15px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold' }).setDepth(6);
    this.levelText = this.add.text(16, 38, '', { fontSize: '12px', color: '#ccc', fontFamily: 'Arial' }).setDepth(6);
    this.questNotif = this.add.text(760, 14, '', { fontSize: '11px', color: '#7cfc00', fontFamily: 'Arial' }).setDepth(6);

    this.add.text(186, 14, 'ENERGY', { fontSize: '10px', color: '#aaa', fontFamily: 'Arial' }).setDepth(6);
    const eBarBg = this.add.graphics().setDepth(6);
    eBarBg.fillStyle(0x333, 0.8);
    eBarBg.fillRoundedRect(186, 28, 130, 12, 4);
    this.energyBarFill = this.add.graphics().setDepth(6);
    this.energyText = this.add.text(186, 44, '', { fontSize: '10px', color: '#fff', fontFamily: 'Arial' }).setDepth(6);

    this.add.text(436, 14, 'EXP', { fontSize: '10px', color: '#aaa', fontFamily: 'Arial' }).setDepth(6);
    const xBarBg = this.add.graphics().setDepth(6);
    xBarBg.fillStyle(0x333, 0.8);
    xBarBg.fillRoundedRect(436, 28, 130, 12, 4);
    this.expBarFill = this.add.graphics().setDepth(6);
    this.expText = this.add.text(436, 44, '', { fontSize: '10px', color: '#fff', fontFamily: 'Arial' }).setDepth(6);

    this.weatherText = this.add.text(610, 27, '', { fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold' }).setDepth(6);

    const questCount = this.quests.filter((q: any) => q.progress >= q.target && !q.completed).length;
    this.questNotif.setText(questCount > 0 ? `Quests: ${questCount} ready!` : '');

    this.updateHUD();
  }

  private updateHUD() {
    if (!this.player) return;
    this.gpText.setText(`GP: ${this.player.gp}`);
    this.levelText.setText(`Lv.${this.player.level} ${this.player.username}${this.player.expansion_level ? ` | Farm +${this.player.expansion_level}` : ''}`);

    const ePct = this.player.max_energy > 0 ? this.player.energy / this.player.max_energy : 0;
    const eColor = ePct > 0.5 ? 0x4fc3f7 : ePct > 0.25 ? 0xFFA726 : 0xf44336;
    this.energyBarFill.clear();
    this.energyBarFill.fillStyle(eColor, 1);
    this.energyBarFill.fillRoundedRect(186, 28, Math.max(130 * ePct, 0), 12, 4);
    this.energyText.setText(`${this.player.energy}/${this.player.max_energy}`);

    const xPct = this.player.expForNext > 0 ? this.player.currentExp / this.player.expForNext : 0;
    this.expBarFill.clear();
    this.expBarFill.fillStyle(0x7cfc00, 1);
    this.expBarFill.fillRoundedRect(436, 28, Math.max(130 * xPct, 0), 12, 4);
    this.expText.setText(`${this.player.currentExp}/${this.player.expForNext}`);
  }

  private createBottomMenu() {
    const g = this.add.graphics();
    g.fillStyle(0x2d2d44, 0.9);
    g.fillRoundedRect(10, 580, 880, 50, 8);
    g.setDepth(5);

    const btns: [number, string, string, string, () => void][] = [
      [80, 'Shop', 'btn_gold', 'icon_shop', () => this.scene.launch('ShopScene')],
      [200, 'Inventory', 'btn_small', 'icon_inventory', () => this.showOverlay('inventory')],
      [320, 'Tools', 'btn_small', 'icon_tools', () => this.showOverlay('tools')],
      [440, 'Quests', 'btn_green', 'icon_quests', () => this.showOverlay('quests')],
      [560, 'Expand', 'btn_gold', 'icon_expand', () => this.showOverlay('expand')],
      [760, 'Achievements', 'btn_small', 'icon_achievements', () => this.showOverlay('achievements')],
      [860, 'Logout', 'btn_red', 'icon_logout', () => { setToken(null); clearInterval(this.refreshInterval); this.scene.start('LoginScene'); }],
    ];

    for (const [x, label, tex, iconKey, cb] of btns) {
      const btn = this.add.image(x, 605, tex).setInteractive({ useHandCursor: true }).setDepth(6);
      
      // Beautiful side-by-side alignment: center of button is x
      const icon = this.add.image(x - 22, 605, iconKey).setDepth(7).setScale(1.0);
      const text = this.add.text(x - 8, 605, label, { 
        fontSize: '11px', color: '#fff', fontFamily: 'Arial', fontStyle: 'bold' 
      }).setOrigin(0, 0.5).setDepth(7);

      btn.on('pointerover', () => { btn.setAlpha(0.85); icon.setScale(1.1); });
      btn.on('pointerout', () => { btn.setAlpha(1.0); icon.setScale(1.0); });
      btn.on('pointerdown', cb);
    }
  }

  private onPlotClick(idx: number) {
    const plot = this.plots[idx];
    if (!plot) return;
    this.showActionMenu(plot, idx);
  }

  private showActionMenu(plot: PlotData, idx: number) {
    if (this.actionMenu) { this.actionMenu.destroy(); this.actionMenu = null; }

    const col = idx % this.gridCols;
    const row = Math.floor(idx / this.gridCols);
    const mx = GRID_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2;
    const my = GRID_OFFSET_Y + row * TILE_SIZE;

    const container = this.add.container(mx, my - 20).setDepth(20);

    const actions: { label: string; cb: () => void; texKey: string; iconKey?: string }[] = [];

    if (plot.state === 'empty') {
      const cropOpts = ['Carrot', 'Corn', 'Tomato', 'Rice', 'Strawberry', 'Pumpkin', 'Watermelon'];
      for (const crop of cropOpts) {
        const qty = this.seedsOwned[crop] || 0;
        actions.push({ label: `${crop} (${qty})`, cb: () => this.doPlant(plot, crop), texKey: qty > 0 ? 'btn_green' : 'btn_red', iconKey: `crop_${crop}` });
      }
      
      // Soil upgrades options
      if (plot.soil_type === 'normal') {
        actions.push({ label: 'Upgrade Fertile (150 GP)', cb: () => this.doUpgradeSoil(plot, 'fertile'), texKey: 'btn_gold' });
      } else if (plot.soil_type === 'fertile') {
        actions.push({ label: 'Upgrade Rich (500 GP)', cb: () => this.doUpgradeSoil(plot, 'rich'), texKey: 'btn_gold' });
      }
    } else if (['seeded', 'sprout', 'young', 'mature'].includes(plot.state)) {
      const cd = this.getCropByName(plot.crop_type || '');
      const watered = plot.water_count >= (cd?.waterNeeded || 99);
      if (!watered) actions.push({ label: 'Water (1 Energy)', cb: () => this.doWater(plot), texKey: 'btn_small' });
      else actions.push({ label: 'Fully Watered', cb: () => {}, texKey: 'btn' });

      // Fertilizers support
      const fertBasicQty = this.fertilizersOwned['Basic Fertilizer'] || 0;
      const fertSuperQty = this.fertilizersOwned['Super Fertilizer'] || 0;
      
      actions.push({ label: `Basic Fert (${fertBasicQty})`, cb: () => this.doApplyFertilizer(plot, 'Basic Fertilizer'), texKey: fertBasicQty > 0 ? 'btn_green' : 'btn_red' });
      actions.push({ label: `Super Fert (${fertSuperQty})`, cb: () => this.doApplyFertilizer(plot, 'Super Fertilizer'), texKey: fertSuperQty > 0 ? 'btn_green' : 'btn_red' });

      actions.push({ label: 'Remove (1 Energy)', cb: () => this.doRemove(plot), texKey: 'btn_red' });
    } else if (plot.state === 'ready') {
      actions.push({ label: 'Harvest!', cb: () => this.doHarvest(plot), texKey: 'btn_gold' });
    } else if (plot.state === 'withered') {
      actions.push({ label: 'Remove (1 Energy)', cb: () => this.doRemove(plot), texKey: 'btn_red' });
    }

    const panelH = Math.max(actions.length * 36 + 50, 100);
    const bg = this.add.image(0, panelH / 2 - 20, 'panel_small').setDisplaySize(240, panelH);
    container.add(bg);

    const title = this.add.text(0, 15 - panelH / 2, plot.crop_type || 'Empty Plot', {
      fontSize: '13px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5);
    container.add(title);

    let y = 45 - panelH / 2;
    for (const a of actions) {
      const btn = this.add.image(0, y, a.texKey).setInteractive({ useHandCursor: true });
      if (a.iconKey) {
        this.add.image(-36, y, a.iconKey).setDepth(7);
        this.add.text(8, y, a.label, { fontSize: '11px', color: '#fff', fontFamily: 'Arial' }).setOrigin(0.5);
      } else {
        this.add.text(0, y, a.label, { fontSize: '11px', color: '#fff', fontFamily: 'Arial' }).setOrigin(0.5);
      }
      btn.on('pointerdown', () => { a.cb(); if (this.actionMenu) { this.actionMenu.destroy(); this.actionMenu = null; } });
      container.add(btn); y += 34;
    }

    const closeBtn = this.add.text(100, 12 - panelH / 2, 'X', { fontSize: '16px', color: '#ff6b6b', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => { if (this.actionMenu) { this.actionMenu.destroy(); this.actionMenu = null; } });
    container.add(closeBtn);

    this.actionMenu = container;
  }

  private async doPlant(plot: PlotData, cropType: string) {
    try {
      const res = await farmApi.plant(plot.id, cropType);
      this.quests = res.quests;
      this.player.energy--;
      await this.refreshFarm();
      this.showToast(`Planted ${cropType}!`);
    } catch (err: any) { this.showToast(err.message, true); }
  }

  private async doWater(plot: PlotData) {
    try {
      const res = await farmApi.water(plot.id);
      this.quests = res.quests;
      this.player.energy--;
      await this.refreshFarm();
      this.showToast('Watered!');

      // Spawn water splash particles
      const col = plot.id % this.gridCols;
      const row = Math.floor(plot.id / this.gridCols);
      const cx = GRID_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2;
      const cy = GRID_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2;

      const splash = this.add.particles(cx, cy, 'water_drop', {
        speed: { min: 40, max: 120 },
        scale: { start: 0.8, end: 0 },
        lifespan: 600,
        quantity: 14,
        maxParticles: 14
      }).setDepth(25);
      this.time.delayedCall(600, () => splash.destroy());
    } catch (err: any) { this.showToast(err.message, true); }
  }

  private async doHarvest(plot: PlotData) {
    try {
      const res = await farmApi.harvest(plot.id);
      
      const oldGp = this.player.gp;
      const oldExp = this.player.exp;
      const earnedGp = res.player.gp - oldGp;
      const earnedExp = res.player.exp - oldExp;

      this.updatePlayerStats(res.player);
      this.quests = res.quests;
      await this.refreshFarm();

      // Spawn floating numbers and confetti!
      const col = plot.id % this.gridCols;
      const row = Math.floor(plot.id / this.gridCols);
      const cx = GRID_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2;
      const cy = GRID_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2;

      this.createFloatingText(cx, cy - 20, `+${earnedGp} GP\n+${earnedExp} EXP`, '#7cfc00');
      this.createConfetti(cx, cy);

      this.showToast(`Harvested ${plot.crop_type}!`);
    } catch (err: any) { this.showToast(err.message, true); }
  }

  private async doRemove(plot: PlotData) {
    try {
      await farmApi.remove(plot.id);
      this.player.energy--;
      await this.refreshFarm();
    } catch (err: any) { this.showToast(err.message, true); }
  }

  // Soil and Fertilizer handlers
  private async doUpgradeSoil(plot: PlotData, soilType: string) {
    try {
      const res = await farmApi.upgradeSoil(plot.id, soilType);
      this.updatePlayerStats(res.player);
      await this.refreshFarm();
      this.showToast(`Soil upgraded to ${soilType === 'fertile' ? 'Fertile' : 'Rich'}!`);
      
      const col = plot.id % this.gridCols;
      const row = Math.floor(plot.id / this.gridCols);
      const cx = GRID_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2;
      const cy = GRID_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2;
      this.createConfetti(cx, cy);
    } catch (err: any) { this.showToast(err.message, true); }
  }

  private async doApplyFertilizer(plot: PlotData, fertilizerType: string) {
    try {
      const res = await farmApi.applyFertilizer(plot.id, fertilizerType);
      this.quests = res.quests;
      await this.refreshFarm();
      this.showToast(`Applied ${fertilizerType}!`);

      const col = plot.id % this.gridCols;
      const row = Math.floor(plot.id / this.gridCols);
      const cx = GRID_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2;
      const cy = GRID_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2;
      
      this.createConfetti(cx, cy);
    } catch (err: any) { this.showToast(err.message, true); }
  }

  // Weather System
  private updateWeather(weather: string) {
    if (this.currentWeather === weather && this.weatherEmitter) return;
    this.currentWeather = weather;

    if (this.weatherEmitter) {
      this.weatherEmitter.stop();
      this.weatherEmitter.destroy();
      this.weatherEmitter = null;
    }
    if (this.lightningTimer) {
      this.lightningTimer.destroy();
      this.lightningTimer = null;
    }

    const badgeText: Record<string, string> = {
      Sunny: '☀️ SUNNY (+25% Growth)',
      Rain: '🌧️ RAIN (Auto-Waters)',
      Storm: '⚡ STORM (Auto-Waters / Wither Risk)',
      Windy: '💨 WINDY',
    };
    const badgeColors: Record<string, string> = {
      Sunny: '#ffd54f',
      Rain: '#4fc3f7',
      Storm: '#e57373',
      Windy: '#a1887f',
    };
    if (this.weatherText) {
      this.weatherText.setText(badgeText[weather] || weather);
      this.weatherText.setColor(badgeColors[weather] || '#ffffff');
    }

    // Weather particles
    if (weather === 'Rain' || weather === 'Storm') {
      const dropCount = weather === 'Storm' ? 120 : 60;
      const speed = weather === 'Storm' ? 450 : 350;
      
      const rainParticles = this.add.particles(0, 0, 'water_drop', {
        x: { min: -100, max: 900 },
        y: -10,
        lifespan: 3000,
        speedY: { min: speed - 50, max: speed + 50 },
        speedX: { min: -80, max: -40 },
        scale: { start: 0.8, end: 0.3 },
        quantity: 2,
        frequency: 1000 / dropCount,
        maxParticles: 400
      });
      rainParticles.setDepth(15);
      this.weatherEmitter = rainParticles;

      if (weather === 'Storm') {
        this.lightningTimer = this.time.addEvent({
          delay: 8000,
          callback: () => {
            const flash = this.add.graphics();
            flash.fillStyle(0xffffff, 0.7);
            flash.fillRect(0, 0, 900, 640);
            flash.setDepth(100);
            this.tweens.add({
              targets: flash,
              alpha: 0,
              duration: 300,
              onComplete: () => flash.destroy()
            });
          },
          loop: true
        });
      }
    } else if (weather === 'Windy') {
      const leafParticles = this.add.particles(0, 0, 'leaf_particle', {
        x: -20,
        y: { min: 50, max: 550 },
        lifespan: 6000,
        speedX: { min: 100, max: 220 },
        speedY: { min: -20, max: 40 },
        rotate: { start: 0, end: 360 },
        scale: { start: 0.9, end: 0.5 },
        quantity: 1,
        frequency: 400,
        maxParticles: 100
      });
      leafParticles.setDepth(15);
      this.weatherEmitter = leafParticles;
    }
  }

  // Animal System
  private async refreshAnimals() {
    try {
      const data = await animalsApi.get();
      this.renderAnimals(data);
    } catch { /* */ }
  }

  private renderAnimals(list: any[]) {
    if (!this.animalsGroup) {
      this.animalsGroup = this.add.group();
    }
    this.animalsGroup.clear(true, true);

    list.forEach((animal) => {
      const lastHarvestTime = new Date(animal.last_harvest).getTime();
      const animalType = animal.animal_type;
      const speedMultiplier = animalType === 'chicken' ? 1.5 : 0.8;
      const harvestPeriod = animalType === 'chicken' ? 3 * 60 * 1000 : 8 * 60 * 1000;
      
      const container = this.add.container(animal.x, animal.y);
      container.setSize(48, 48);
      container.setInteractive(new Phaser.Geom.Rectangle(0, 0, 48, 48), Phaser.Geom.Rectangle.Contains);
      container.setDepth(4);

      const animSprite = this.add.image(0, 0, `animal_${animalType}`);
      container.add(animSprite);

      const isReady = (Date.now() - lastHarvestTime) >= harvestPeriod;
      if (isReady) {
        const productKey = animalType === 'chicken' ? 'icon_egg' : 'icon_milk';
        const prodSprite = this.add.image(0, -28, productKey).setDepth(8);
        container.add(prodSprite);
        
        this.tweens.add({
          targets: prodSprite,
          y: -34,
          duration: 600,
          yoyo: true,
          loop: -1,
          ease: 'Sine.easeInOut'
        });
      }

      container.on('pointerdown', async () => {
        if (isReady) {
          this.doHarvestAnimal(animal.id, container);
        } else {
          const nextReadyMs = lastHarvestTime + harvestPeriod;
          const remainingSec = Math.ceil((nextReadyMs - Date.now()) / 1000);
          this.showToast(`${animalType === 'chicken' ? 'Chicken' : 'Cow'} is resting. Ready in ${remainingSec}s`);
        }
      });

      this.animalsGroup.add(container);

      const wander = () => {
        if (!container.active) return;
        const targetX = Math.max(80, Math.min(820, container.x + (Math.random() * 120 - 60)));
        const targetY = Math.max(220, Math.min(540, container.y + (Math.random() * 80 - 40)));
        
        if (targetX > container.x) {
          animSprite.setScale(1, 1);
        } else {
          animSprite.setScale(-1, 1);
        }

        const dist = Phaser.Math.Distance.Between(container.x, container.y, targetX, targetY);
        const duration = (dist / (25 * speedMultiplier)) * 1000;

        this.tweens.add({
          targets: container,
          x: targetX,
          y: targetY,
          duration: duration,
          ease: 'Linear',
          onComplete: () => {
            if (container.active) {
              this.time.delayedCall(Math.random() * 3000 + 2000, wander);
            }
          }
        });
      };

      this.time.delayedCall(Math.random() * 3000, wander);
    });
  }

  private async doHarvestAnimal(animalId: number, container: Phaser.GameObjects.Container) {
    try {
      const data = await animalsApi.harvest(animalId);
      this.createFloatingText(container.x, container.y - 30, `+${data.reward.gp} GP\n+${data.reward.exp} EXP`, '#ffeb3b');
      this.createConfetti(container.x, container.y);
      this.updatePlayerStats(data.player);
      
      await this.refreshAnimals();
      if (this.currentOverlay === 'quests') {
        this.showOverlay('quests');
      }
      this.showToast("Harvested animal product!");
    } catch (err: any) { this.showToast(err.message, true); }
  }

  // Juiciness effects & celebration animations
  private updatePlayerStats(newPlayer: any) {
    const oldLevel = this.player.level;
    this.player = newPlayer;
    this.updateHUD();
    if (newPlayer.level > oldLevel) {
      this.showLevelUpCelebration(newPlayer.level);
    }
  }

  private showLevelUpCelebration(level: number) {
    this.cameras.main.shake(400, 0.01);
    
    const text = this.add.text(450, 200, `LEVEL UP!\nLEVEL ${level}`, {
      fontSize: '48px',
      color: '#FFD700',
      fontStyle: 'bold',
      fontFamily: 'Arial',
      align: 'center',
      stroke: '#000',
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(150).setScale(0);

    this.tweens.add({
      targets: text,
      scale: 1.2,
      angle: 360,
      duration: 800,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: text,
          alpha: 0,
          y: 100,
          delay: 1500,
          duration: 500,
          onComplete: () => text.destroy()
        });
      }
    });

    for (let k = 0; k < 5; k++) {
      this.time.delayedCall(k * 150, () => {
        this.createConfetti(450 + (Math.random() * 200 - 100), 200 + (Math.random() * 100 - 50));
      });
    }
  }

  private createFloatingText(x: number, y: number, text: string, color: string = '#ffd700') {
    const ftext = this.add.text(x, y, text, {
      fontSize: '14px',
      color: color,
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(99);

    this.tweens.add({
      targets: ftext,
      y: y - 60,
      alpha: 0,
      duration: 1500,
      onComplete: () => ftext.destroy()
    });
  }

  private createConfetti(x: number, y: number) {
    const colors = [0xffc107, 0x4caf50, 0x2196f3, 0xe91e63, 0xffeb3b];
    for (let i = 0; i < 20; i++) {
      const color = Phaser.Utils.Array.GetRandom(colors);
      const conf = this.add.rectangle(x, y, 4, 8, color).setDepth(90);
      
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 150 + 50;
      
      this.tweens.add({
        targets: conf,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed + 50,
        angle: Math.random() * 360,
        alpha: 0,
        duration: 1000 + Math.random() * 500,
        ease: 'Cubic.easeOut',
        onComplete: () => conf.destroy()
      });
    }
  }

  private showOfflinePopup() {
    if (!this.player.offlineEarnings) return;
    const { harvests, totalGp, totalExp } = this.player.offlineEarnings;
    if (!harvests || harvests.length === 0) return;

    const bg = this.add.graphics().setDepth(50);
    bg.fillStyle(0x000, 0.6);
    bg.fillRect(0, 0, 900, 640);
    this.overlayChildren.push(bg);

    const panel = this.add.graphics().setDepth(51);
    panel.fillStyle(0x2d2d44, 1);
    panel.fillRoundedRect(200, 160, 500, 300, 12);
    panel.lineStyle(2, 0xFFD700, 0.8);
    panel.strokeRoundedRect(200, 160, 500, 300, 12);
    this.overlayChildren.push(panel);

    this.overlayChildren.push(this.add.text(450, 190, 'Welcome Back!', { fontSize: '24px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setDepth(52));
    this.overlayChildren.push(this.add.text(450, 225, 'Your farm was busy while you were away:', { fontSize: '13px', color: '#ccc', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(52));

    const cropCounts: Record<string, number> = {};
    for (const h of harvests) cropCounts[h.crop] = (cropCounts[h.crop] || 0) + 1;
    let y = 260;
    for (const [crop, count] of Object.entries(cropCounts)) {
      this.overlayChildren.push(this.add.text(450, y, `${count}x ${crop}`, { fontSize: '14px', color: '#fff', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(52));
      y += 22;
    }

    this.overlayChildren.push(this.add.text(450, y + 10, `Earned: ${totalGp} GP  +  ${totalExp} EXP`, { fontSize: '16px', color: '#7cfc00', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setDepth(52));

    const okBtn = this.add.image(450, 420, 'btn_gold').setInteractive({ useHandCursor: true }).setDepth(52);
    this.overlayChildren.push(okBtn);
    this.overlayChildren.push(this.add.text(450, 420, 'OK', { fontSize: '16px', color: '#fff', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setDepth(53));
    okBtn.on('pointerdown', () => { for (const c of this.overlayChildren) c.destroy(); this.overlayChildren = []; });
  }

  private clearOverlay() {
    this.currentOverlay = null;
    for (const c of this.overlayChildren) c.destroy();
    this.overlayChildren = [];
    if (this.overlayBg) { this.overlayBg.destroy(); this.overlayBg = null; }
  }

  private currentOverlay: string | null = null;

  private showOverlay(type: 'inventory' | 'tools' | 'quests' | 'expand' | 'achievements') {
    this.clearOverlay();
    this.currentOverlay = type;

    const bg = this.add.graphics().setDepth(50);
    bg.fillStyle(0x000, 0.6);
    bg.fillRect(0, 0, 900, 640);
    this.overlayBg = bg;

    const panel = this.add.graphics().setDepth(51);
    panel.fillStyle(0x2d2d44, 1);
    panel.fillRoundedRect(30, 40, 840, 560, 12);
    panel.lineStyle(2, 0x4a90d9, 0.5);
    panel.strokeRoundedRect(30, 40, 840, 560, 12);
    this.overlayChildren.push(panel);

    const title: Record<string, string> = { inventory: 'Inventory', tools: 'Tools & Upgrades', quests: 'Quests', expand: 'Farm Expansion', achievements: 'Achievements' };
    this.overlayChildren.push(this.add.text(450, 65, title[type], { fontSize: '22px', color: '#FFD700', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setDepth(52));

    const closeBtn = this.add.text(830, 55, 'X', { fontSize: '20px', color: '#ff6b6b', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(52);
    closeBtn.on('pointerdown', () => this.clearOverlay());
    this.overlayChildren.push(closeBtn);

    if (type === 'inventory') this.showInventoryPanel();
    else if (type === 'tools') this.showToolsPanel();
    else if (type === 'quests') this.showQuestsPanel();
    else if (type === 'expand') this.showExpandPanel();
    else if (type === 'achievements') this.showAchievementsPanel();
  }

  private addText(x: number, y: number, text: string, style?: any): Phaser.GameObjects.Text {
    const t = this.add.text(x, y, text, { fontSize: '13px', color: '#ddd', fontFamily: 'Arial', ...style }).setDepth(52);
    this.overlayChildren.push(t);
    return t;
  }

  private addBtn(x: number, y: number, label: string, texKey: string, cb: () => void) {
    const btn = this.add.image(x, y, texKey).setInteractive({ useHandCursor: true }).setDepth(52);
    this.overlayChildren.push(btn);
    this.overlayChildren.push(this.add.text(x, y, label, { fontSize: '12px', color: '#fff', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setDepth(53));
    btn.on('pointerdown', cb);
  }

  private async showInventoryPanel() {
    try {
      const inv = await inventoryApi.get();
      let y = 100;

      // Seeds
      this.addText(80, y, 'Seeds', { fontSize: '16px', color: '#4fc3f7', fontStyle: 'bold' }); y += 30;
      for (const s of inv.seeds) { 
        const icon = this.add.image(100, y + 8, `crop_${s.item_name}`).setScale(1.1).setDepth(52);
        this.overlayChildren.push(icon);
        this.addText(120, y, `${s.item_name}: ${s.quantity}`); 
        y += 26; 
      }
      if (inv.seeds.length === 0) { this.addText(100, y, 'No seeds.', { color: '#666' }); y += 26; }

      // Fertilizers
      const fertilizers = inv.all ? inv.all.filter((item: any) => item.item_type === 'fertilizer') : [];
      if (fertilizers.length > 0) {
        y += 10;
        this.addText(80, y, 'Fertilizers', { fontSize: '16px', color: '#ffb74d', fontStyle: 'bold' }); y += 30;
        for (const f of fertilizers) {
          const iconKey = f.item_name === 'Basic Fertilizer' ? 'fertilizer_basic' : 'fertilizer_super';
          const icon = this.add.image(100, y + 8, iconKey).setScale(0.8).setDepth(52);
          this.overlayChildren.push(icon);
          this.addText(120, y, `${f.item_name}: ${f.quantity}`);
          y += 26;
        }
      }

      // Harvested Crops
      y = Math.max(y + 10, 320);
      this.addText(80, y, 'Harvested Crops', { fontSize: '16px', color: '#7cfc00', fontStyle: 'bold' }); y += 30;
      if (inv.crops.length === 0) { this.addText(100, y, 'No crops yet.', { color: '#666' }); y += 26; }
      for (const c of inv.crops) {
        const sp = this.sellPrice(c.item_name);
        const sellBtn = this.add.text(680, y, `[Sell 1 for ${sp} GP]`, { fontSize: '12px', color: '#FFD700', fontFamily: 'Arial' }).setInteractive({ useHandCursor: true }).setDepth(52);
        this.overlayChildren.push(sellBtn);
        sellBtn.on('pointerdown', async () => {
          try {
            const res = await shopApi.sell('crop', c.item_name, 1);
            this.showToast(`Sold! +${res.earned} GP`);
            await this.loadPlayerData();
            this.updateHUD();
            this.clearOverlay();
          } catch (err: any) { this.showToast(err.message, true); }
        });
        
        const icon = this.add.image(100, y + 8, `crop_${c.item_name}`).setScale(1.1).setDepth(52);
        this.overlayChildren.push(icon);
        this.addText(120, y, `${c.item_name}: ${c.quantity}`);
        y += 26;
      }
      this.addBtn(450, Math.min(y + 40, 560), 'Close', 'btn_small', () => this.clearOverlay());
    } catch { this.showToast('Failed to load inventory', true); }
  }

  private async showToolsPanel() {
    try {
      const tools = this.player.tools || await toolsApi.get();
      let y = 110;
      this.addText(80, y, 'Your Tools', { fontSize: '16px', color: '#4fc3f7', fontStyle: 'bold' }); y += 35;

      const labels: Record<string, string> = { WateringCan: 'Watering Can', Hoe: 'Hoe', Harvester: 'Harvester', Tractor: 'Tractor', Sprinkler: 'Sprinkler' };

      for (const t of tools) {
        const name = labels[t.tool_name] || t.tool_name;
        const cost = this.upgradeCost(t.level);
        this.addText(100, y, `${name}  Lv.${t.level}/5`, { fontSize: '15px', color: '#fff', fontStyle: 'bold' });
        this.addText(100, y + 22, this.toolBonus(t.tool_name, t.level), { fontSize: '11px', color: '#aaa' });

        if (t.level < 5) {
          const canAfford = this.player.gp >= cost;
          this.addBtn(680, y + 12, `Upgrade ${cost}GP`, canAfford ? 'btn_gold' : 'btn_red', async () => {
            if (!canAfford) { this.showToast('Not enough GP!', true); return; }
            try {
              const res = await farmApi.upgradeTool(t.tool_name);
              this.showToast(`Upgraded ${name} to Lv.${res.tool.level}!`);
              await this.loadPlayerData();
              await this.refreshFarm();
              this.clearOverlay();
            } catch (err: any) { this.showToast(err.message, true); }
          });
        } else {
          this.addText(680, y + 12, 'MAX LEVEL', { fontSize: '13px', color: '#7cfc00', fontStyle: 'bold' });
        }
        y += 70;
      }
      this.addBtn(450, Math.min(y + 20, 560), 'Close', 'btn_small', () => this.clearOverlay());
    } catch { this.showToast('Failed to load tools', true); }
  }

  private async showQuestsPanel() {
    try {
      const qs = this.quests.length > 0 ? this.quests : await questApi.get();
      this.quests = qs;
      let y = 110;

      const daily = qs.filter((q: any) => q.quest_type === 'daily');
      const story = qs.filter((q: any) => q.quest_type === 'story');

      if (daily.length > 0) {
        this.addText(80, y, 'Daily Quests', { fontSize: '16px', color: '#4fc3f7', fontStyle: 'bold' }); y += 30;
        for (const q of daily) {
          const pct = Math.min(q.progress / q.target * 100, 100);
          const done = q.progress >= q.target && !q.completed;
          this.addText(100, y, `${q.quest_name}: ${q.progress}/${q.target} (${Math.floor(pct)}%)  ${done ? '✔ READY!' : ''}`, { color: done ? '#7cfc00' : '#ddd' });
          y += 22;
          this.addText(120, y, `Reward: ${q.reward_gp} GP + ${q.reward_exp} EXP`, { fontSize: '11px', color: '#aaa' }); y += 22;
          if (done) {
            this.addBtn(680, y - 30, 'Claim', 'btn_gold', async () => {
              try {
                const res = await questApi.claim(q.id);
                this.player = res.player;
                this.showToast(`Claimed! +${q.reward_gp} GP +${q.reward_exp} EXP`);
                q.completed = 1;
                await this.refreshFarm();
                this.clearOverlay();
              } catch (err: any) { this.showToast(err.message, true); }
            });
          }
          y += 10;
        }
      }

      y = Math.max(y + 10, 280);
      if (story.length > 0) {
        this.addText(80, y, 'Story Quests', { fontSize: '16px', color: '#FFD700', fontStyle: 'bold' }); y += 30;
        for (const q of story) {
          const pct = Math.min(q.progress / q.target * 100, 100);
          const done = q.progress >= q.target && !q.completed;
          this.addText(100, y, `${q.quest_name}: ${q.progress}/${q.target}  ${done ? '✔ CLAIM READY' : q.completed ? '✓ Completed' : ''}`, { color: q.completed ? '#666' : done ? '#7cfc00' : '#ddd' });
          y += 22;
          this.addText(120, y, `${q.description} | Reward: ${q.reward_gp} GP + ${q.reward_exp} EXP`, { fontSize: '11px', color: '#aaa' }); y += 22;
          if (done) {
            this.addBtn(680, y - 30, 'Claim', 'btn_gold', async () => {
              try {
                const res = await questApi.claim(q.id);
                this.player = res.player;
                this.showToast(`Claimed! +${q.reward_gp} GP +${q.reward_exp} EXP`);
                q.completed = 1;
                await this.refreshFarm();
                this.clearOverlay();
              } catch (err: any) { this.showToast(err.message, true); }
            });
          }
          y += 10;
        }
      }

      this.addBtn(450, Math.min(y + 30, 560), 'Close', 'btn_small', () => this.clearOverlay());
    } catch { this.showToast('Failed to load quests', true); }
  }

  private async showExpandPanel() {
    const expansionLevel = this.player.expansion_level || 0;
    const expansions = [
      { level: 1, name: 'Small Plot', cost: 500, desc: '7×6 farm grid' },
      { level: 2, name: 'Medium Plot', cost: 5000, desc: '8×7 farm grid' },
      { level: 3, name: 'Large Plot', cost: 25000, desc: '9×8 farm grid' },
      { level: 4, name: 'River Area', cost: 50000, desc: '10×9 farm grid' },
      { level: 5, name: 'Mountain Farm', cost: 100000, desc: '12×10 farm grid' },
    ];

    let y = 110;
    this.addText(80, y, `Current Farm: ${this.gridCols}×${this.gridRows}`, { fontSize: '16px', color: '#4fc3f7', fontStyle: 'bold' }); y += 35;

    for (const ex of expansions) {
      const unlocked = expansionLevel >= ex.level;
      const nextUp = expansionLevel + 1 === ex.level;

      this.addText(100, y, `${ex.name} — ${ex.desc}`, { fontSize: '15px', color: unlocked ? '#aaa' : '#fff', fontStyle: 'bold' });
      y += 22;

      if (unlocked) {
        this.addText(120, y, '✓ Unlocked', { fontSize: '13px', color: '#7cfc00' });
      } else if (nextUp) {
        const canAfford = this.player.gp >= ex.cost;
        this.addText(120, y, `Cost: ${ex.cost} GP`, { fontSize: '13px', color: canAfford ? '#FFD700' : '#ff6b6b' });
        if (canAfford) {
          this.addBtn(680, y, 'Expand!', 'btn_gold', async () => {
            try {
              const res = await farmApi.expand();
              this.showToast(`Expanded to ${res.name}! +${res.addedPlots} plots`);
              await this.loadPlayerData();
              await this.refreshFarm();
              this.clearOverlay();
            } catch (err: any) { this.showToast(err.message, true); }
          });
        }
      } else {
        this.addText(120, y, 'Complete previous expansion first', { fontSize: '13px', color: '#666' });
      }
      y += 40;
    }

    this.addBtn(450, Math.min(y + 10, 560), 'Close', 'btn_small', () => this.clearOverlay());
  }

  private async showAchievementsPanel() {
    try {
      const achievements = await achievementApi.get();
      let y = 110;

      this.addText(80, y, 'Achievements', { fontSize: '16px', color: '#FFD700', fontStyle: 'bold' }); y += 35;

      const unlocked = achievements.filter((a: any) => a.unlocked);
      const locked = achievements.filter((a: any) => !a.unlocked);

      for (const a of [...unlocked, ...locked]) {
        const icon = a.unlocked ? '🏆' : '🔒';
        this.addText(100, y, `${icon} ${a.label}`, { fontSize: '15px', color: a.unlocked ? '#7cfc00' : '#666', fontStyle: 'bold' }); y += 22;
        this.addText(120, y, a.description + (a.unlocked ? '' : ` | Reward: ${a.reward_gp} GP`), { fontSize: '11px', color: a.unlocked ? '#aaa' : '#555' }); y += 28;
      }

      this.addBtn(450, Math.min(y + 20, 560), 'Close', 'btn_small', () => this.clearOverlay());
    } catch { this.showToast('Failed to load achievements', true); }
  }

  private upgradeCost(level: number): number {
    return [0, 200, 500, 1500, 5000, 99999][level] || 99999;
  }

  private toolBonus(name: string, level: number): string {
    const bonuses: Record<string, string[]> = {
      WateringCan: ['Basic watering', '+10% speed', '+20% area', 'Auto water 1', '-1 energy'],
      Hoe: ['Basic tilling', '+10% speed', '+20% area', 'Auto till', '-1 energy'],
      Harvester: ['Manual harvest', '+10% speed', '+20% area', 'Auto harvest', '-1 energy'],
      Tractor: ['Single tile', '2 tiles', '3 tiles', 'Row', 'Auto pilot'],
      Sprinkler: ['Locked', '1 plot/day', '3/day', '6/day', '12/day'],
    };
    return (bonuses[name] || [''])[level - 1] || '';
  }

  private sellPrice(cropName: string): number {
    const prices: Record<string, number> = { Carrot: 6, Corn: 22, Tomato: 50, Rice: 85, Strawberry: 160, Pumpkin: 425, Watermelon: 750 };
    return prices[cropName] || 0;
  }

  private showToast(text: string, isError = false) {
    const msg = this.add.text(450, 340, text, {
      fontSize: '16px', color: isError ? '#ff6b6b' : '#FFD700', fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0).setDepth(100);

    this.tweens.add({ targets: msg, alpha: 1, duration: 200, yoyo: true, hold: 1800, onComplete: () => msg.destroy() });
  }
}
