import { Router } from 'express';
import { getAll, getById, create, update, remove } from '../controllers/timetableController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateIdParam, handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getAll);
router.get('/:id', validateIdParam, handleValidation, getById);
router.post('/', create);
router.put('/:id', validateIdParam, handleValidation, update);
router.delete('/:id', validateIdParam, handleValidation, remove);

export default router;
