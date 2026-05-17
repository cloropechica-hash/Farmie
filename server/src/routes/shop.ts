import { Router, Response } from 'express';
import { getDb } from '../db/init.js';
import { AuthRequest } from '../middleware/auth.js';
import { CROPS, type CropName } from '../economy/crops.js';

const router = Router();

const SHOP_ITEMS = [
  ...Object.values(CROPS).map((c) => ({
    id: `seed-${c.name.toLowerCase()}`,
    name: c.name,
    type: 'seed',
    buyPrice: c.seedCost,
    sellPrice: c.sellPrice,
    description: `${c.name} seed — grows in ${c.growTimeMinutes}min`,
  })),
  {
    id: 'fertilizer-basic',
    name: 'Basic Fertilizer',
    type: 'fertilizer',
    buyPrice: 20,
    sellPrice: 0,
    description: 'Reduces crop remaining growth time by 50%.',
  },
  {
    id: 'fertilizer-super',
    name: 'Super Fertilizer',
    type: 'fertilizer',
    buyPrice: 50,
    sellPrice: 0,
    description: 'Instantly makes the crop ready to harvest!',
  },
  {
    id: 'animal-chicken',
    name: 'Chicken',
    type: 'animal',
    buyPrice: 150,
    sellPrice: 0,
    description: 'Grazes on farm. Lays eggs every 3 minutes.',
  },
  {
    id: 'animal-cow',
    name: 'Cow',
    type: 'animal',
    buyPrice: 400,
    sellPrice: 0,
    description: 'Grazes on farm. Produces milk every 8 minutes.',
  },
];

router.get('/items', (_req: AuthRequest, res: Response) => {
  res.json(SHOP_ITEMS);
});

router.post('/buy', (req: AuthRequest, res: Response) => {
  const { itemId, quantity = 1 } = req.body;
  const db = getDb();

  const shopItem = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!shopItem) {
    res.status(400).json({ error: 'Unknown item' });
    return;
  }

  const totalCost = shopItem.buyPrice * quantity;
  const player = db.prepare('SELECT gp FROM players WHERE id = ?').get(req.playerId) as any;
  if (player.gp < totalCost) {
    res.status(400).json({ error: 'Not enough GP' });
    return;
  }

  db.prepare('UPDATE players SET gp = gp - ? WHERE id = ?').run(totalCost, req.playerId);

  if (shopItem.type === 'animal') {
    const now = new Date().toISOString();
    const animalType = shopItem.id.split('-')[1]; // 'chicken' or 'cow'
    for (let k = 0; k < quantity; k++) {
      const x = Math.floor(Math.random() * 650) + 120;
      const y = Math.floor(Math.random() * 240) + 240;
      db.prepare('INSERT INTO animals (player_id, animal_type, purchased_at, last_harvest, x, y) VALUES (?, ?, ?, ?, ?, ?)')
        .run(req.playerId, animalType, now, now, x, y);
    }
  } else {
    // seed or fertilizer
    const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
      .get(req.playerId, shopItem.type, shopItem.name) as any;
    if (inv) {
      db.prepare('UPDATE inventory SET quantity = quantity + ? WHERE id = ?').run(quantity, inv.id);
    } else {
      db.prepare('INSERT INTO inventory (player_id, item_type, item_name, quantity) VALUES (?, ?, ?, ?)')
        .run(req.playerId, shopItem.type, shopItem.name, quantity);
    }
  }

  res.json({ success: true, cost: totalCost, quantity });
});

router.post('/sell', (req: AuthRequest, res: Response) => {
  const { itemType, itemName, quantity = 1 } = req.body;
  const db = getDb();

  const inv = db.prepare('SELECT * FROM inventory WHERE player_id = ? AND item_type = ? AND item_name = ?')
    .get(req.playerId, itemType, itemName) as any;

  if (!inv || inv.quantity < quantity) {
    res.status(400).json({ error: 'Not enough items to sell' });
    return;
  }

  let sellPrice = 0;
  if (itemType === 'crop') {
    const crop = CROPS[itemName as CropName];
    if (crop) sellPrice = Math.floor(crop.sellPrice * 0.5);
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
