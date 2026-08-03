import { Router } from 'express';
import { getProfile, updateProfile, uploadPhoto, uploadResume, deleteAccount } from '../controllers/profileController.js';
import { authenticateToken } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/photo', upload.single('photo'), uploadPhoto);
router.post('/resume', upload.single('resume'), uploadResume);
router.delete('/', deleteAccount);

export default router;
