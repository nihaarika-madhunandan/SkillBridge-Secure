import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats } from '../controllers/projectController.js';
import { authenticateToken } from '../middleware/auth.js';
import { uploadScreenshot, handleUploadError, verifyUploadedFile } from '../middleware/upload.js';
import { validateProject, validateProjectUpdate, validateIdParam, validatePagination, handleValidation } from '../middleware/validate.js';
import { uploadsLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/', validatePagination, handleValidation, getAll);
router.get('/:id', validateIdParam, handleValidation, getById);
router.post('/', uploadsLimiter, uploadScreenshot, handleUploadError, verifyUploadedFile, validateProject, handleValidation, create);
router.put('/:id', validateIdParam, handleValidation, uploadsLimiter, uploadScreenshot, handleUploadError, verifyUploadedFile, validateProjectUpdate, handleValidation, update);
router.delete('/:id', validateIdParam, handleValidation, remove);

export default router;
