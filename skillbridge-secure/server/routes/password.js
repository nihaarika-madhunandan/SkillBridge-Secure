import { Router } from 'express';
import { analyze } from '../controllers/passwordController.js';
import { optionalAuth } from '../middleware/auth.js';
import { validatePasswordReport, handleValidation } from '../middleware/validate.js';
import { analyzeLimiter } from '../middleware/rateLimits.js';

const router = Router();
router.post('/analyze', optionalAuth, analyzeLimiter, validatePasswordReport, handleValidation, analyze);
export default router;
