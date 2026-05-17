import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { getAchievements } from '../economy/achievements.js';

const router = Router();

router.get('/', (req: AuthRequest, res: Response) => {
  const achievements = getAchievements(req.playerId!);
  res.json(achievements);
});

export default router;
