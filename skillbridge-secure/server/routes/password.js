import { Router } from 'express';
import { analyze } from '../controllers/passwordController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();
router.post('/analyze', optionalAuth, analyze);
export default router;
