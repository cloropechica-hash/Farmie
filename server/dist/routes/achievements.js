import { Router } from 'express';
import { getAchievements } from '../economy/achievements.js';
const router = Router();
router.get('/', (req, res) => {
    const achievements = getAchievements(req.playerId);
    res.json(achievements);
});
export default router;
//# sourceMappingURL=achievements.js.map