import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats } from '../controllers/internshipController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateInternship, validateInternshipUpdate, validateIdParam, validatePagination, handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/', validatePagination, handleValidation, getAll);
router.get('/:id', validateIdParam, handleValidation, getById);
router.post('/', validateInternship, handleValidation, create);
router.put('/:id', validateIdParam, validateInternshipUpdate, handleValidation, update);
router.delete('/:id', validateIdParam, handleValidation, remove);

export default router;
