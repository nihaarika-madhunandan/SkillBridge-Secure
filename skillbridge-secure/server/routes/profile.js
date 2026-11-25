import { Router } from 'express';
import { getProfile, updateProfile, uploadPhoto, uploadResume, deleteAccount } from '../controllers/profileController.js';
import { authenticateToken } from '../middleware/auth.js';
import { uploadProfilePhoto, uploadResume as uploadResumeFile, handleUploadError, verifyUploadedFile } from '../middleware/upload.js';
import { validateProfileUpdate, handleValidation } from '../middleware/validate.js';
import { uploadsLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getProfile);
router.put('/', validateProfileUpdate, handleValidation, updateProfile);
router.post('/photo', uploadsLimiter, uploadProfilePhoto, handleUploadError, verifyUploadedFile, uploadPhoto);
router.post('/resume', uploadsLimiter, uploadResumeFile, handleUploadError, verifyUploadedFile, uploadResume);
router.delete('/', deleteAccount);

export default router;
