import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats } from '../controllers/certificateController.js';
import { authenticateToken } from '../middleware/auth.js';
import { uploadCertificate, handleUploadError, verifyUploadedFile } from '../middleware/upload.js';
import { validateCertificate, validateCertificateUpdate, validateIdParam, validatePagination, handleValidation } from '../middleware/validate.js';
import { uploadsLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/', validatePagination, handleValidation, getAll);
router.get('/:id', validateIdParam, handleValidation, getById);
router.post('/', uploadsLimiter, uploadCertificate, handleUploadError, verifyUploadedFile, validateCertificate, handleValidation, create);
router.put('/:id', validateIdParam, handleValidation, uploadsLimiter, uploadCertificate, handleUploadError, verifyUploadedFile, validateCertificateUpdate, handleValidation, update);
router.delete('/:id', validateIdParam, handleValidation, remove);

export default router;
