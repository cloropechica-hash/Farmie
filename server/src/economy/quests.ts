import { getDb } from '../db/init.js';

interface QuestDef {
  quest_type: string;
  quest_name: string;
  description: string;
  objective: string;
  target: number;
  reward_gp: number;
  reward_exp: number;
}

const DAILY_QUESTS: QuestDef[] = [
  { quest_type: 'daily', quest_name: 'Daily Harvest', description: 'Harvest crops to earn rewards', objective: 'harvest', target: 10, reward_gp: 200, reward_exp: 50 },
  { quest_type: 'daily', quest_name: 'Water Master', description: 'Water your growing crops', objective: 'water', target: 20, reward_gp: 150, reward_exp: 40 },
  { quest_type: 'daily', quest_name: 'Green Thumb', description: 'Plant new seeds on your farm', objective: 'plant', target: 15, reward_gp: 150, reward_exp: 35 },
];

const STORY_QUESTS: QuestDef[] = [
  { quest_type: 'story', quest_name: 'First Steps', description: 'Plant your very first crop', objective: 'plant', target: 1, reward_gp: 50, reward_exp: 20 },
  { quest_type: 'story', quest_name: 'Getting Started', description: 'Harvest 5 crops from your farm', objective: 'harvest', target: 5, reward_gp: 100, reward_exp: 40 },
  { quest_type: 'story', quest_name: 'Watering Pro', description: 'Water crops 10 times', objective: 'water', target: 10, reward_gp: 80, reward_exp: 30 },
  { quest_type: 'story', quest_name: 'Crop Collector', description: 'Harvest 25 crops total', objective: 'harvest', target: 25, reward_gp: 300, reward_exp: 100 },
  { quest_type: 'story', quest_name: 'Earning Gold', description: 'Earn a total of 1,000 GP from harvesting', objective: 'earn_gp', target: 1000, reward_gp: 500, reward_exp: 150 },
  { quest_type: 'story', quest_name: 'Level Up', description: 'Reach level 5', objective: 'reach_level', target: 5, reward_gp: 1000, reward_exp: 300 },
];

export function createStarterQuests(playerId: number) {
  const db = getDb();
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM quests WHERE player_id = ? AND quest_type = ?').get(playerId, 'story') as any;
  if (existing.cnt > 0) return;

  const insert = db.prepare(
    'INSERT INTO quests (player_id, quest_type, quest_name, description, objective, target, reward_gp, reward_exp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const q of STORY_QUESTS) {
    insert.run(playerId, q.quest_type, q.quest_name, q.description, q.objective, q.target, q.reward_gp, q.reward_exp);
  }
}

export function refreshDailyQuests(playerId: number) {
  const db = getDb();

  const unclaimed = db.prepare(
    'SELECT COUNT(*) as cnt FROM quests WHERE player_id = ? AND quest_type = ? AND completed = 0'
  ).get(playerId, 'daily') as any;

  if (unclaimed.cnt > 0) return;

  db.prepare('DELETE FROM quests WHERE player_id = ? AND quest_type = ?').run(playerId, 'daily');

  const insert = db.prepare(
    'INSERT INTO quests (player_id, quest_type, quest_name, description, objective, target, reward_gp, reward_exp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const q of DAILY_QUESTS) {
    insert.run(playerId, q.quest_type, q.quest_name, q.description, q.objective, q.target, q.reward_gp, q.reward_exp);
  }
}

export function updateQuestProgress(playerId: number, objective: string, amount: number = 1) {
  const db = getDb();
  const result = db.prepare(
    'UPDATE quests SET progress = MIN(progress + ?, target) WHERE player_id = ? AND objective = ? AND completed = 0 AND progress < target'
  ).run(amount, playerId, objective);
  return result.changes > 0;
}

export function checkQuestStatus(playerId: number) {
  const db = getDb();
  return db.prepare('SELECT * FROM quests WHERE player_id = ? ORDER BY quest_type, id').all(playerId);
}

export function getQuestCounts(playerId: number) {
  const db = getDb();
  const all = db.prepare('SELECT objective, SUM(progress) as total FROM quests WHERE player_id = ? AND completed = 0 GROUP BY objective').all(playerId) as any[];
  const counts: Record<string, number> = { harvest: 0, water: 0, plant: 0, earn_gp: 0 };
  for (const row of all) {
    counts[row.objective] = row.total;
  }
  return counts;
}
