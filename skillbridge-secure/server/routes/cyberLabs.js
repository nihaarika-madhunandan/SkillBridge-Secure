import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats, getLeaderboard } from '../controllers/cyberLabController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/leaderboard', getLeaderboard);
router.get('/', getAll);
router.get('/:id', getById);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

export default router;
