import { getDb } from '../db/init.js';
const ACHIEVEMENTS = [
    {
        name: 'first_harvest', label: 'First Harvest', description: 'Harvest your first crop',
        check: (pid, db) => {
            const r = db.prepare("SELECT COUNT(*) as cnt FROM inventory WHERE player_id = ? AND item_type = 'crop' AND quantity > 0").get(pid);
            return r.cnt > 0;
        }, reward_gp: 100,
    },
    {
        name: 'farmer_level_5', label: 'Growing Strong', description: 'Reach level 5',
        check: (pid, db) => {
            const r = db.prepare('SELECT level FROM players WHERE id = ?').get(pid);
            return r.level >= 5;
        }, reward_gp: 500,
    },
    {
        name: 'harvest_100', label: 'Crop Master', description: 'Harvest 100 crops',
        check: (pid, db) => {
            const r = db.prepare("SELECT SUM(quantity) as total FROM inventory WHERE player_id = ? AND item_type = 'crop'").get(pid);
            return (r.total || 0) >= 100;
        }, reward_gp: 2000,
    },
    {
        name: 'earn_10000', label: 'Millionaire', description: 'Earn 10,000 GP total (cumulative)',
        check: (pid, db) => {
            const r = db.prepare('SELECT gp FROM players WHERE id = ?').get(pid);
            return r.gp >= 10000;
        }, reward_gp: 1000,
    },
    {
        name: 'all_crops', label: 'Botanist', description: 'Harvest every crop type at least once',
        check: (pid, db) => {
            const r = db.prepare("SELECT COUNT(*) as cnt FROM inventory WHERE player_id = ? AND item_type = 'crop'").get(pid);
            return r.cnt >= 5;
        }, reward_gp: 3000,
    },
];
export function checkAchievements(playerId) {
    const db = getDb();
    const unlocked = db.prepare('SELECT achievement_name FROM achievements WHERE player_id = ?').all(playerId);
    const unlockedNames = new Set(unlocked.map((a) => a.achievement_name));
    for (const ach of ACHIEVEMENTS) {
        if (unlockedNames.has(ach.name))
            continue;
        if (ach.check(playerId, db)) {
            db.prepare('INSERT INTO achievements (player_id, achievement_name) VALUES (?, ?)').run(playerId, ach.name);
            db.prepare('UPDATE players SET gp = gp + ? WHERE id = ?').run(ach.reward_gp, playerId);
        }
    }
}
export function getAchievements(playerId) {
    const db = getDb();
    const unlocked = db.prepare('SELECT achievement_name, unlocked_at FROM achievements WHERE player_id = ?').all(playerId);
    const unlockedMap = new Map(unlocked.map((a) => [a.achievement_name, a.unlocked_at]));
    return ACHIEVEMENTS.map((ach) => ({
        name: ach.name,
        label: ach.label,
        description: ach.description,
        reward_gp: ach.reward_gp,
        unlocked: unlockedMap.has(ach.name),
        unlockedAt: unlockedMap.get(ach.name) || null,
    }));
}
//# sourceMappingURL=achievements.js.map