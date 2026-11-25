import { Router } from 'express';
import { analyze } from '../controllers/urlController.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateURLReport, handleValidation } from '../middleware/validate.js';
import { analyzeLimiter } from '../middleware/rateLimits.js';

const router = Router();
router.post('/analyze', optionalAuth, analyzeLimiter, validateURLReport, handleValidation, analyze);
export default router;
