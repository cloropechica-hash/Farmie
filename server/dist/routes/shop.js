import { Router } from 'express';
import { getDb } from '../db/init.js';
import { CROPS } from '../economy/crops.js';
const router = Router();
const SHOP_ITEMS = Object.values(CROPS).map((c) => ({
    id: `seed-${c.name.toLowerCase()}`,
    name: c.name,
    type: 'seed',
    buyPrice: c.seedCost,
    sellPrice: c.sellPrice,
    description: `${c.name} seed — grows in ${c.growTimeMinutes}min`,
}));
router.get('/items', (_req, res) => {
    res.json(SHOP_ITEMS);
});
router.post('/buy', (req, res) => {
    const { itemId, quantity = 1 } = req.body;
    const db = getDb();
    const shopItem = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!shopItem) {
        res.status(400).json({ error: 'Unknown item' });
        return;
    }
    const totalCost = shopItem.buyPrice * quantity;
    const player = db.prepare('SELECT gp FROM players WHERE id = ?').get(req.playerId);
    if (player.gp < totalCost) {
        res.status(400).json({ error: 'Not enough GP' });
        return;
    }
    db.prepare('UPDATE players SET gp = gp - ? WHERE id = ?').run(totalCost, req.playerId);
    const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
        .get(req.playerId, shopItem.type, shopItem.name);
    if (inv) {
        db.prepare('UPDATE inventory SET quantity = quantity + ? WHERE id = ?').run(quantity, inv.id);
    }
    else {
        db.prepare('INSERT INTO inventory (player_id, item_type, item_name, quantity) VALUES (?, ?, ?, ?)')
            .run(req.playerId, shopItem.type, shopItem.name, quantity);
    }
    res.json({ success: true, cost: totalCost, quantity });
});
router.post('/sell', (req, res) => {
    const { itemType, itemName, quantity = 1 } = req.body;
    const db = getDb();
    const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
        .get(req.playerId, itemType, itemName);
    if (!inv || inv.quantity < quantity) {
        res.status(400).json({ error: 'Not enough items to sell' });
        return;
    }
    let sellPrice = 0;
    if (itemType === 'crop') {
        const crop = CROPS[itemName];
        if (crop)
            sellPrice = Math.floor(crop.sellPrice * 0.5);
    }
    if (sellPrice === 0) {
        res.status(400).json({ error: 'Cannot sell this item' });
        return;
    }
    const totalGp = sellPrice * quantity;
    db.prepare('UPDATE inventory SET quantity = quantity - ? WHERE id = ?').run(quantity, inv.id);
    db.prepare('UPDATE players SET gp = gp + ? WHERE id = ?').run(totalGp, req.playerId);
    res.json({ success: true, earned: totalGp, quantity });
});
export default router;
//# sourceMappingURL=shop.js.map