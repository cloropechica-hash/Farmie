import { Router, Response } from 'express';
import { getDb } from '../db/init.js';
import { AuthRequest } from '../middleware/auth.js';
import { getCropData, calcGrowthState, calcWithered } from '../economy/crops.js';
import { calcLevel, calcMaxEnergy } from '../economy/leveling.js';
import { updateQuestProgress, checkQuestStatus } from '../economy/quests.js';
import { checkAchievements } from '../economy/achievements.js';
import { getWeatherAtTime } from '../economy/weather.js';

const TOOL_UPGRADE_COSTS: Record<number, number> = {
  1: 200, 2: 500, 3: 1500, 4: 5000, 5: 20000,
};

const EXPANSION_COSTS: Record<number, { cols: number; rows: number; cost: number; name: string }> = {
  1: { cols: 7, rows: 6, cost: 500, name: 'Small Plot' },
  2: { cols: 8, rows: 7, cost: 5000, name: 'Medium Plot' },
  3: { cols: 9, rows: 8, cost: 25000, name: 'Large Plot' },
  4: { cols: 10, rows: 9, cost: 50000, name: 'River Area' },
  5: { cols: 12, rows: 10, cost: 100000, name: 'Mountain Farm' },
};

const router = Router();

router.get('/', (req: AuthRequest, res: Response) => {
  const db = getDb();
  const now = new Date().toISOString();
  const plots = db.prepare('SELECT * FROM plots WHERE player_id = ?').all(req.playerId) as any[];
  const weather = getWeatherAtTime(Date.now());

  const enriched = plots.map((plot) => {
    const cropData = plot.crop_type ? getCropData(plot.crop_type) : null;
    
    // Auto watering if it's currently raining or storming
    if (plot.crop_type && ['seeded', 'sprout', 'young', 'mature'].includes(plot.state) && cropData) {
      if ((weather === 'Rain' || weather === 'Storm') && plot.water_count < cropData.waterNeeded) {
        plot.water_count = cropData.waterNeeded;
        db.prepare('UPDATE plots SET water_count = ? WHERE id = ?').run(plot.water_count, plot.id);
      }
    }

    if (plot.state === 'seeded' || plot.state === 'sprout' || plot.state === 'young' || plot.state === 'mature') {
      if (calcWithered(plot.crop_type, plot.planted_at, now)) {
        plot.state = 'withered';
        db.prepare('UPDATE plots SET state = ? WHERE id = ?').run('withered', plot.id);
      } else {
        plot.state = calcGrowthState(plot.crop_type, plot.planted_at, now);
        db.prepare('UPDATE plots SET state = ? WHERE id = ?').run(plot.state, plot.id);
      }
    }
    plot.growTimeMinutes = cropData?.growTimeMinutes || 0;
    return plot;
  });

  const dims = db.prepare('SELECT MAX(x) as mx, MAX(y) as my FROM plots WHERE player_id = ?').get(req.playerId) as any;
  const curExp = db.prepare('SELECT expansion_level FROM players WHERE id = ?').get(req.playerId) as any;

  res.json({
    plots: enriched,
    gridCols: (dims?.mx || 5) + 1,
    gridRows: (dims?.my || 5) + 1,
    expansionLevel: curExp?.expansion_level || 0,
    weather,
  });
});

router.post('/plant', (req: AuthRequest, res: Response) => {
  const { plotId, cropType } = req.body;
  const db = getDb();
  const now = new Date().toISOString();

  const plot = db.prepare('SELECT * FROM plots WHERE id = ? AND player_id = ?').get(plotId, req.playerId) as any;
  if (!plot) { res.status(404).json({ error: 'Plot not found' }); return; }
  if (plot.state !== 'empty') { res.status(400).json({ error: 'Plot is not empty' }); return; }

  const crop = getCropData(cropType);
  if (!crop) { res.status(400).json({ error: 'Unknown crop type' }); return; }

  const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
    .get(req.playerId, 'seed', cropType) as any;
  if (!inv || inv.quantity < 1) { res.status(400).json({ error: 'No seeds available' }); return; }

  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.energy < 1) { res.status(400).json({ error: 'Not enough energy' }); return; }

  db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ?').run(inv.id);
  db.prepare('UPDATE players SET energy = energy - 1 WHERE id = ?').run(req.playerId);
  db.prepare('UPDATE plots SET state = ?, crop_type = ?, planted_at = ?, water_count = 0, fertilizer = 0 WHERE id = ?')
    .run('seeded', cropType, now, plotId);

  updateQuestProgress(req.playerId!, 'plant');
  checkAchievements(req.playerId!);

  const updatedPlot = db.prepare('SELECT * FROM plots WHERE id = ?').get(plotId);
  const quests = checkQuestStatus(req.playerId!);
  res.json({ plot: updatedPlot, quests });
});

router.post('/water', (req: AuthRequest, res: Response) => {
  const { plotId } = req.body;
  const db = getDb();

  const plot = db.prepare('SELECT * FROM plots WHERE id = ? AND player_id = ?').get(plotId, req.playerId) as any;
  if (!plot) { res.status(404).json({ error: 'Plot not found' }); return; }

  const growingStates = ['seeded', 'sprout', 'young', 'mature'];
  if (!growingStates.includes(plot.state)) { res.status(400).json({ error: 'Crop is not in a growing state' }); return; }

  const crop = getCropData(plot.crop_type);
  if (!crop) { res.status(400).json({ error: 'Unknown crop' }); return; }
  if (plot.water_count >= crop.waterNeeded) { res.status(400).json({ error: 'Already fully watered' }); return; }

  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.energy < 1) { res.status(400).json({ error: 'Not enough energy' }); return; }

  db.prepare('UPDATE players SET energy = energy - 1 WHERE id = ?').run(req.playerId);
  db.prepare('UPDATE plots SET water_count = water_count + 1 WHERE id = ?').run(plotId);

  updateQuestProgress(req.playerId!, 'water');
  checkAchievements(req.playerId!);

  const updatedPlot = db.prepare('SELECT * FROM plots WHERE id = ?').get(plotId);
  const quests = checkQuestStatus(req.playerId!);
  res.json({ plot: updatedPlot, quests });
});

router.post('/harvest', (req: AuthRequest, res: Response) => {
  const { plotId } = req.body;
  const db = getDb();

  const plot = db.prepare('SELECT * FROM plots WHERE id = ? AND player_id = ?').get(plotId, req.playerId) as any;
  if (!plot) { res.status(404).json({ error: 'Plot not found' }); return; }
  if (plot.state !== 'ready') { res.status(400).json({ error: 'Crop is not ready to harvest' }); return; }

  const crop = getCropData(plot.crop_type);
  if (!crop) { res.status(400).json({ error: 'Unknown crop' }); return; }

  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.energy < 1) { res.status(400).json({ error: 'Not enough energy' }); return; }

  const soilBonus = plot.soil_type === 'fertile' ? 1.2 : plot.soil_type === 'rich' ? 1.5 : 1;
  const gpReward = Math.floor(crop.sellPrice * soilBonus);
  const expReward = Math.floor(crop.expReward * soilBonus);

  db.prepare('UPDATE players SET gp = gp + ?, exp = exp + ?, energy = energy - 1 WHERE id = ?')
    .run(gpReward, expReward, req.playerId);
  db.prepare('UPDATE plots SET state = ?, crop_type = NULL, planted_at = NULL, water_count = 0, fertilizer = 0 WHERE id = ?')
    .run('empty', plotId);

  updateQuestProgress(req.playerId!, 'harvest');
  updateQuestProgress(req.playerId!, 'earn_gp', gpReward);

  const playerLevel = calcLevel(player.exp + expReward);
  const maxEnergy = calcMaxEnergy(playerLevel.level);
  db.prepare('UPDATE players SET level = ?, max_energy = ? WHERE id = ? AND level < ?')
    .run(playerLevel.level, maxEnergy, req.playerId, playerLevel.level);

  const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
    .get(req.playerId, 'crop', crop.name) as any;
  if (inv) {
    db.prepare('UPDATE inventory SET quantity = quantity + 1 WHERE id = ?').run(inv.id);
  } else {
    db.prepare('INSERT INTO inventory (player_id, item_type, item_name, quantity) VALUES (?, ?, ?, ?)')
      .run(req.playerId, 'crop', crop.name, 1);
  }

  checkAchievements(req.playerId!);

  const updatedPlayer = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  delete updatedPlayer.password_hash;
  const levelInfo = calcLevel(updatedPlayer.exp);
  const quests = checkQuestStatus(req.playerId!);

  res.json({
    reward: { gp: gpReward, exp: expReward },
    player: { ...updatedPlayer, currentExp: levelInfo.currentExp, expForNext: levelInfo.expForNext, maxEnergy },
    quests,
  });
});

router.post('/remove', (req: AuthRequest, res: Response) => {
  const { plotId } = req.body;
  const db = getDb();

  const plot = db.prepare('SELECT * FROM plots WHERE id = ? AND player_id = ?').get(plotId, req.playerId) as any;
  if (!plot) { res.status(404).json({ error: 'Plot not found' }); return; }
  if (plot.state !== 'withered') { res.status(400).json({ error: 'Plot is not withered' }); return; }

  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.energy < 1) { res.status(400).json({ error: 'Not enough energy' }); return; }

  db.prepare('UPDATE players SET energy = energy - 1 WHERE id = ?').run(req.playerId);
  db.prepare('UPDATE plots SET state = ?, crop_type = NULL, planted_at = NULL, water_count = 0, fertilizer = 0 WHERE id = ?')
    .run('empty', plotId);

  res.json({ plot: db.prepare('SELECT * FROM plots WHERE id = ?').get(plotId) });
});

router.post('/upgrade-tool', (req: AuthRequest, res: Response) => {
  const { toolName } = req.body;
  const db = getDb();

  const tool = db.prepare('SELECT * FROM equipment WHERE player_id = ? AND tool_name = ?').get(req.playerId, toolName) as any;
  if (!tool) { res.status(404).json({ error: 'Tool not found' }); return; }
  if (tool.level >= 5) { res.status(400).json({ error: 'Tool is already max level' }); return; }

  const cost = TOOL_UPGRADE_COSTS[tool.level];
  const player = db.prepare('SELECT gp FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.gp < cost) { res.status(400).json({ error: `Not enough GP. Need ${cost} GP` }); return; }

  db.prepare('UPDATE players SET gp = gp - ? WHERE id = ?').run(cost, req.playerId);
  db.prepare('UPDATE equipment SET level = level + 1 WHERE id = ?').run(tool.id);

  const updatedTool = db.prepare('SELECT * FROM equipment WHERE id = ?').get(tool.id);
  res.json({ tool: updatedTool, cost });
});

router.post('/expand', (req: AuthRequest, res: Response) => {
  const db = getDb();
  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  const currentLevel = player.expansion_level || 0;

  const next = EXPANSION_COSTS[currentLevel + 1];
  if (!next) { res.status(400).json({ error: 'Farm fully expanded!' }); return; }

  if (player.gp < next.cost) { res.status(400).json({ error: `Need ${next.cost} GP to expand` }); return; }

  db.prepare('UPDATE players SET gp = gp - ?, expansion_level = ? WHERE id = ?').run(next.cost, currentLevel + 1, req.playerId);

  const existing = db.prepare('SELECT MAX(x) as mx, MAX(y) as my FROM plots WHERE player_id = ?').get(req.playerId) as any;
  const startX = (existing.mx || -1) + 1;
  const startY = (existing.my || -1) + 1;

  const insertPlot = db.prepare('INSERT INTO plots (player_id, x, y, state) VALUES (?, ?, ?, ?)');
  let added = 0;

  if (next.cols > (existing.mx || -1) + 1) {
    for (let x = (existing.mx || -1) + 1; x < next.cols; x++) {
      for (let y = 0; y < (existing.my || -1) + 1; y++) {
        insertPlot.run(req.playerId, x, y, 'empty');
        added++;
      }
    }
  }

  if (next.rows > (existing.my || -1) + 1) {
    for (let y = (existing.my || -1) + 1; y < next.rows; y++) {
      for (let x = 0; x < next.cols; x++) {
        const exists = db.prepare('SELECT id FROM plots WHERE player_id = ? AND x = ? AND y = ?').get(req.playerId, x, y);
        if (!exists) {
          insertPlot.run(req.playerId, x, y, 'empty');
          added++;
        }
      }
    }
  }

  res.json({ success: true, level: currentLevel + 1, name: next.name, cost: next.cost, addedPlots: added, cols: next.cols, rows: next.rows });
});

router.post('/upgrade-soil', (req: AuthRequest, res: Response) => {
  const { plotId, soilType } = req.body;
  const db = getDb();

  const plot = db.prepare('SELECT * FROM plots WHERE id = ? AND player_id = ?').get(plotId, req.playerId) as any;
  if (!plot) { res.status(404).json({ error: 'Plot not found' }); return; }

  const costs: Record<string, number> = { fertile: 150, rich: 500 };
  const cost = costs[soilType];
  if (!cost) { res.status(400).json({ error: 'Invalid soil type' }); return; }

  const player = db.prepare('SELECT gp FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.gp < cost) { res.status(400).json({ error: `Not enough GP! Need ${cost} GP` }); return; }

  db.prepare('UPDATE players SET gp = gp - ? WHERE id = ?').run(cost, req.playerId);
  db.prepare('UPDATE plots SET soil_type = ? WHERE id = ?').run(soilType, plotId);

  const updatedPlot = db.prepare('SELECT * FROM plots WHERE id = ?').get(plotId);
  const updatedPlayer = db.prepare('SELECT gp, level, exp, energy, max_energy FROM players WHERE id = ?').get(req.playerId);

  res.json({ plot: updatedPlot, player: updatedPlayer });
});

router.post('/apply-fertilizer', (req: AuthRequest, res: Response) => {
  const { plotId, fertilizerType } = req.body;
  const db = getDb();

  const plot = db.prepare('SELECT * FROM plots WHERE id = ? AND player_id = ?').get(plotId, req.playerId) as any;
  if (!plot) { res.status(404).json({ error: 'Plot not found' }); return; }

  const growingStates = ['seeded', 'sprout', 'young', 'mature'];
  if (!growingStates.includes(plot.state)) { res.status(400).json({ error: 'Plot does not have a growing crop' }); return; }

  const crop = getCropData(plot.crop_type);
  if (!crop) { res.status(400).json({ error: 'Unknown crop' }); return; }

  const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
    .get(req.playerId, 'fertilizer', fertilizerType) as any;
  if (!inv || inv.quantity < 1) { res.status(400).json({ error: `No ${fertilizerType} in inventory` }); return; }

  db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ?').run(inv.id);

  if (fertilizerType === 'Super Fertilizer') {
    const newPlantedMs = Date.now() - (crop.growTimeMinutes * 60 * 1000 + 5000);
    const newPlantedStr = new Date(newPlantedMs).toISOString();
    db.prepare('UPDATE plots SET planted_at = ?, state = ? WHERE id = ?').run(newPlantedStr, 'ready', plotId);
  } else if (fertilizerType === 'Basic Fertilizer') {
    const nowMs = Date.now();
    const plantedMs = new Date(plot.planted_at).getTime();
    const totalMs = crop.growTimeMinutes * 60 * 1000;
    const elapsedMs = nowMs - plantedMs;
    const remainingMs = totalMs - elapsedMs;
    if (remainingMs > 0) {
      const newPlantedMs = plantedMs - remainingMs / 2;
      const newPlantedStr = new Date(newPlantedMs).toISOString();
      db.prepare('UPDATE plots SET planted_at = ? WHERE id = ?').run(newPlantedStr, plotId);
    }
  } else {
    res.status(400).json({ error: 'Unknown fertilizer type' });
    return;
  }

  const updatedPlot = db.prepare('SELECT * FROM plots WHERE id = ?').get(plotId);
  const quests = checkQuestStatus(req.playerId!);

  res.json({ plot: updatedPlot, quests });
});

export default router;
