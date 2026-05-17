import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getDb } from './db/init.js';
import { authMiddleware } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import playerRoutes from './routes/player.js';
import farmRoutes from './routes/farm.js';
import shopRoutes from './routes/shop.js';
import questRoutes from './routes/quests.js';
import achievementRoutes from './routes/achievements.js';
import animalRoutes from './routes/animals.js';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], credentials: true }));
app.use(express.json());

getDb();

app.use('/api/auth', authRoutes);
app.use('/api/player', authMiddleware, playerRoutes);
app.use('/api/farm', authMiddleware, farmRoutes);
app.use('/api/shop', authMiddleware, shopRoutes);
app.use('/api/quests', authMiddleware, questRoutes);
app.use('/api/achievements', authMiddleware, achievementRoutes);
app.use('/api/animals', authMiddleware, animalRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Farming game server running on http://localhost:${PORT}`);
});
