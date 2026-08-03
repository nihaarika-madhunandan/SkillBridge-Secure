import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats } from '../controllers/certificateController.js';
import { authenticateToken } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/', getAll);
router.get('/:id', getById);
router.post('/', upload.single('file'), create);
router.put('/:id', upload.single('file'), update);
router.delete('/:id', remove);

export default router;
