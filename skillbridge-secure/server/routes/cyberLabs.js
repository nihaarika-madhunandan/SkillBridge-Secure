import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats, getLeaderboard } from '../controllers/cyberLabController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateCyberLab, validateCyberLabUpdate, validateIdParam, validatePagination, handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/leaderboard', getLeaderboard);
router.get('/', validatePagination, handleValidation, getAll);
router.get('/:id', validateIdParam, handleValidation, getById);
router.post('/', validateCyberLab, handleValidation, create);
router.put('/:id', validateIdParam, validateCyberLabUpdate, handleValidation, update);
router.delete('/:id', validateIdParam, handleValidation, remove);

export default router;
