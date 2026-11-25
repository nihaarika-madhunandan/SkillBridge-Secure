import { Router } from 'express';
import { getAll, getStats, getUpcoming, getById, create, update, remove } from '../controllers/reminderController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateIdParam, handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/upcoming', getUpcoming);
router.get('/', getAll);
router.get('/:id', validateIdParam, handleValidation, getById);
router.post('/', create);
router.put('/:id', validateIdParam, handleValidation, update);
router.delete('/:id', validateIdParam, handleValidation, remove);

export default router;
