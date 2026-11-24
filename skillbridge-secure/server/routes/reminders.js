import { Router } from 'express';
import { getAll, getUpcoming, getById, create, update, remove } from '../controllers/reminderController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/upcoming', getUpcoming);
router.get('/', getAll);
router.get('/:id', getById);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

export default router;
