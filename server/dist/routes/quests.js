import { Router } from 'express';
import { getDb } from '../db/init.js';
import { calcLevel, calcMaxEnergy } from '../economy/leveling.js';
const router = Router();
router.get('/', (req, res) => {
    const db = getDb();
    const quests = db.prepare('SELECT * FROM quests WHERE player_id = ?').all(req.playerId);
    res.json(quests);
});
router.post('/claim', (req, res) => {
    const { questId } = req.body;
    const db = getDb();
    const quest = db.prepare('SELECT * FROM quests WHERE id = ? AND player_id = ?').get(questId, req.playerId);
    if (!quest) {
        res.status(404).json({ error: 'Quest not found' });
        return;
    }
    if (quest.completed) {
        res.status(400).json({ error: 'Quest already claimed' });
        return;
    }
    if (quest.progress < quest.target) {
        res.status(400).json({ error: 'Quest not yet completed' });
        return;
    }
    db.prepare('UPDATE players SET gp = gp + ?, exp = exp + ? WHERE id = ?')
        .run(quest.reward_gp, quest.reward_exp, req.playerId);
    db.prepare('UPDATE quests SET completed = 1 WHERE id = ?').run(questId);
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(req.playerId);
    const levelInfo = calcLevel(player.exp);
    const maxEnergy = calcMaxEnergy(levelInfo.level);
    db.prepare('UPDATE players SET level = ?, max_energy = ? WHERE id = ? AND level < ?')
        .run(levelInfo.level, maxEnergy, req.playerId, levelInfo.level);
    delete player.password_hash;
    res.json({
        quest,
        player: { ...player, currentExp: levelInfo.currentExp, expForNext: levelInfo.expForNext, maxEnergy },
    });
});
export default router;
//# sourceMappingURL=quests.js.map