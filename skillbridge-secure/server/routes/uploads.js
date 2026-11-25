import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { serveUpload } from '../controllers/uploadController.js';

const router = Router();

router.get('/:category/:filename', optionalAuth, serveUpload);

export default router;
