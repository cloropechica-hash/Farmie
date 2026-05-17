import { Router, Response } from 'express';
import { getDb } from '../db/init.js';
import { AuthRequest } from '../middleware/auth.js';
import { calcLevel, calcMaxEnergy } from '../economy/leveling.js';
import { updateQuestProgress, checkQuestStatus } from '../economy/quests.js';
import { checkAchievements } from '../economy/achievements.js';

const router = Router();

const ANIMAL_COSTS: Record<string, { cost: number; name: string; harvestTimeMinutes: number; gpReward: number; expReward: number }> = {
  chicken: { cost: 150, name: 'Chicken', harvestTimeMinutes: 3, gpReward: 15, expReward: 5 },
  cow: { cost: 400, name: 'Cow', harvestTimeMinutes: 8, gpReward: 50, expReward: 15 },
};

router.get('/', (req: AuthRequest, res: Response) => {
  const db = getDb();
  const animals = db.prepare('SELECT * FROM animals WHERE player_id = ?').all(req.playerId);
  res.json(animals);
});

router.post('/buy', (req: AuthRequest, res: Response) => {
  const { animalType } = req.body;
  const db = getDb();

  const cfg = ANIMAL_COSTS[animalType];
  if (!cfg) {
    res.status(400).json({ error: 'Unknown animal type' });
    return;
  }

  const player = db.prepare('SELECT gp FROM players WHERE id = ?').get(req.playerId) as any;
  if (!player || player.gp < cfg.cost) {
    res.status(400).json({ error: `Need ${cfg.cost} GP to buy a ${cfg.name}` });
    return;
  }

  const now = new Date().toISOString();
  // Place animal randomly on the screen within grass margins
  // X: [100, 800], Y: [220, 500] (avoid overlapping bottom menu and top HUD)
  const x = Math.floor(Math.random() * 700) + 100;
  const y = Math.floor(Math.random() * 280) + 220;

  db.prepare('UPDATE players SET gp = gp - ? WHERE id = ?').run(cfg.cost, req.playerId);
  
  const result = db.prepare(
    'INSERT INTO animals (player_id, animal_type, purchased_at, last_harvest, x, y) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.playerId, animalType, now, now, x, y);

  const animalId = result.lastInsertRowid;
  const newAnimal = db.prepare('SELECT * FROM animals WHERE id = ?').get(animalId);
  const updatedPlayer = db.prepare('SELECT gp, level, exp, energy, max_energy FROM players WHERE id = ?').get(req.playerId);

  res.json({ animal: newAnimal, player: updatedPlayer });
});

router.post('/harvest', (req: AuthRequest, res: Response) => {
  const { animalId } = req.body;
  const db = getDb();

  const animal = db.prepare('SELECT * FROM animals WHERE id = ? AND player_id = ?').get(animalId, req.playerId) as any;
  if (!animal) {
    res.status(404).json({ error: 'Animal not found' });
    return;
  }

  const cfg = ANIMAL_COSTS[animal.animal_type];
  if (!cfg) {
    res.status(400).json({ error: 'Unknown animal configuration' });
    return;
  }

  const lastHarvest = new Date(animal.last_harvest).getTime();
  const elapsedMinutes = (Date.now() - lastHarvest) / (1000 * 60);

  if (elapsedMinutes < cfg.harvestTimeMinutes) {
    const remainingSeconds = Math.ceil((cfg.harvestTimeMinutes - elapsedMinutes) * 60);
    res.status(400).json({ error: `Not ready! Wait another ${remainingSeconds}s` });
    return;
  }

  const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.energy < 1) {
    res.status(400).json({ error: 'Not enough energy to harvest animal' });
    return;
  }

  const now = new Date().toISOString();
  const gpReward = cfg.gpReward;
  const expReward = cfg.expReward;

  db.prepare('UPDATE players SET gp = gp + ?, exp = exp + ?, energy = energy - 1 WHERE id = ?')
    .run(gpReward, expReward, req.playerId);
  db.prepare('UPDATE animals SET last_harvest = ? WHERE id = ?').run(now, animalId);

  updateQuestProgress(req.playerId!, 'earn_gp', gpReward);
  checkAchievements(req.playerId!);

  const playerLevel = calcLevel(player.exp + expReward);
  const maxEnergy = calcMaxEnergy(playerLevel.level);
  db.prepare('UPDATE players SET level = ?, max_energy = ? WHERE id = ? AND level < ?')
    .run(playerLevel.level, maxEnergy, req.playerId, playerLevel.level);

  const updatedPlayer = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId) as any;
  delete updatedPlayer.password_hash;
  const levelInfo = calcLevel(updatedPlayer.exp);
  const updatedAnimal = db.prepare('SELECT * FROM animals WHERE id = ?').get(animalId);
  const quests = checkQuestStatus(req.playerId!);

  res.json({
    reward: { gp: gpReward, exp: expReward },
    player: { ...updatedPlayer, currentExp: levelInfo.currentExp, expForNext: levelInfo.expForNext, maxEnergy },
    animal: updatedAnimal,
    quests,
  });
});

export default router;
