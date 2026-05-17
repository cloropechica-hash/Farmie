import { Router } from 'express';
import { getDb } from '../db/init.js';
import { calcLevel, calcMaxEnergy } from '../economy/leveling.js';
import { calcGrowthState, calcWithered, getCropData } from '../economy/crops.js';
import { refreshDailyQuests } from '../economy/quests.js';
const router = Router();
function calcOfflineEarnings(playerId) {
    const db = getDb();
    const plots = db.prepare('SELECT * FROM plots WHERE player_id = ?').all(playerId);
    const now = new Date().toISOString();
    const results = [];
    let totalGp = 0;
    let totalExp = 0;
    for (const plot of plots) {
        if (plot.state !== 'ready') {
            if (plot.state === 'seeded' || plot.state === 'sprout' || plot.state === 'young' || plot.state === 'mature') {
                if (calcWithered(plot.crop_type, plot.planted_at, now)) {
                    plot.state = 'withered';
                    db.prepare('UPDATE plots SET state = ? WHERE id = ?').run('withered', plot.id);
                }
                else {
                    plot.state = calcGrowthState(plot.crop_type, plot.planted_at, now);
                    db.prepare('UPDATE plots SET state = ? WHERE id = ?').run(plot.state, plot.id);
                    if (plot.state === 'ready') {
                        const crop = getCropData(plot.crop_type);
                        if (crop) {
                            const gpReward = Math.floor(crop.sellPrice);
                            const expReward = Math.floor(crop.expReward);
                            results.push({ crop: plot.crop_type, gp: gpReward, exp: expReward });
                            totalGp += gpReward;
                            totalExp += expReward;
                            db.prepare('UPDATE players SET gp = gp + ?, exp = exp + ? WHERE id = ?').run(gpReward, expReward, playerId);
                            db.prepare('UPDATE plots SET state = ?, crop_type = NULL, planted_at = NULL, water_count = 0, fertilizer = 0 WHERE id = ?').run('empty', plot.id);
                            const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
                                .get(playerId, 'crop', crop.name);
                            if (inv) {
                                db.prepare('UPDATE inventory SET quantity = quantity + 1 WHERE id = ?').run(inv.id);
                            }
                            else {
                                db.prepare('INSERT INTO inventory (player_id, item_type, item_name, quantity) VALUES (?, ?, ?, ?)')
                                    .run(playerId, 'crop', crop.name, 1);
                            }
                        }
                    }
                }
            }
        }
    }
    return { harvests: results, totalGp, totalExp };
}
router.get('/', (req, res) => {
    const db = getDb();
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId);
    if (!player) {
        res.status(404).json({ error: 'Player not found' });
        return;
    }
    const levelInfo = calcLevel(player.exp);
    const maxEnergy = calcMaxEnergy(levelInfo.level);
    const now = new Date().toISOString();
    const lastLogin = new Date(player.last_login).getTime();
    const elapsed = Date.now() - lastLogin;
    const energyRegen = Math.floor(elapsed / (5 * 60 * 1000));
    const newEnergy = Math.min(player.energy + energyRegen, maxEnergy);
    let offlineEarnings = null;
    if (energyRegen > 0) {
        db.prepare('UPDATE players SET energy = ?, last_login = ?, level = ?, max_energy = ? WHERE id = ?')
            .run(newEnergy, now, levelInfo.level, maxEnergy, req.playerId);
        player.energy = newEnergy;
        player.last_login = now;
        const earnings = calcOfflineEarnings(req.playerId);
        if (earnings.harvests.length > 0) {
            offlineEarnings = earnings;
            const newLevelInfo = calcLevel(player.exp + earnings.totalExp);
            if (newLevelInfo.level > levelInfo.level) {
                db.prepare('UPDATE players SET level = ? WHERE id = ?').run(newLevelInfo.level, req.playerId);
            }
        }
        refreshDailyQuests(req.playerId);
    }
    const tools = db.prepare('SELECT * FROM equipment WHERE player_id = ?').all(req.playerId);
    delete player.password_hash;
    res.json({
        ...player,
        currentExp: levelInfo.currentExp,
        expForNext: levelInfo.expForNext,
        maxEnergy,
        tools,
        offlineEarnings,
    });
});
router.get('/inventory', (req, res) => {
    const db = getDb();
    const items = db.prepare('SELECT * FROM inventory WHERE player_id = ?').all(req.playerId);
    const seeds = items.filter((i) => i.item_type === 'seed');
    const crops = items.filter((i) => i.item_type === 'crop');
    const materials = items.filter((i) => i.item_type === 'material');
    res.json({ seeds, crops, materials, all: items });
});
router.get('/tools', (req, res) => {
    const db = getDb();
    const tools = db.prepare('SELECT * FROM equipment WHERE player_id = ?').all(req.playerId);
    res.json(tools);
});
export default router;
//# sourceMappingURL=player.js.map