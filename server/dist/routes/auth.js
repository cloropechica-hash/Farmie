import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/init.js';
import { generateToken } from '../middleware/auth.js';
import { refreshDailyQuests, createStarterQuests } from '../economy/quests.js';
const router = Router();
router.post('/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        res.status(400).json({ error: 'Username and password required' });
        return;
    }
    if (username.length < 3 || password.length < 4) {
        res.status(400).json({ error: 'Username (3+) and password (4+) too short' });
        return;
    }
    const db = getDb();
    const existing = db.prepare('SELECT id FROM players WHERE username = ?').get(username);
    if (existing) {
        res.status(409).json({ error: 'Username already taken' });
        return;
    }
    const hash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();
    const result = db.prepare('INSERT INTO players (username, password_hash, last_login) VALUES (?, ?, ?)').run(username, hash, now);
    const playerId = result.lastInsertRowid;
    const insertPlot = db.prepare('INSERT INTO plots (player_id, x, y, state) VALUES (?, ?, ?, ?)');
    for (let x = 0; x < 6; x++) {
        for (let y = 0; y < 6; y++) {
            insertPlot.run(playerId, x, y, 'empty');
        }
    }
    db.prepare('INSERT INTO equipment (player_id, tool_name, level) VALUES (?, ?, ?)').run(playerId, 'WateringCan', 1);
    db.prepare('INSERT INTO equipment (player_id, tool_name, level) VALUES (?, ?, ?)').run(playerId, 'Hoe', 1);
    db.prepare('INSERT INTO inventory (player_id, item_type, item_name, quantity) VALUES (?, ?, ?, ?)').run(playerId, 'seed', 'Carrot', 10);
    db.prepare('INSERT INTO inventory (player_id, item_type, item_name, quantity) VALUES (?, ?, ?, ?)').run(playerId, 'seed', 'Corn', 5);
    createStarterQuests(playerId);
    refreshDailyQuests(playerId);
    const token = generateToken(playerId, username);
    res.status(201).json({ token, playerId, username });
});
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        res.status(400).json({ error: 'Username and password required' });
        return;
    }
    const db = getDb();
    const player = db.prepare('SELECT * FROM players WHERE username = ?').get(username);
    if (!player) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
    }
    if (!bcrypt.compareSync(password, player.password_hash)) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
    }
    db.prepare('UPDATE players SET last_login = ? WHERE id = ?')
        .run(new Date().toISOString(), player.id);
    const token = generateToken(player.id, player.username);
    res.json({ token, playerId: player.id, username: player.username });
});
export default router;
//# sourceMappingURL=auth.js.map