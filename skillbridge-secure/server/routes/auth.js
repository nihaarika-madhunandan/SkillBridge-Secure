import { Router } from 'express';
import { register, login, logout, getMe, getSession, changePassword } from '../controllers/authController.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { getCsrfToken } from '../middleware/csrf.js';
import { validateRegistration, validateLogin, validateChangePassword, handleValidation } from '../middleware/validate.js';
import { registerLimiter, loginLimiter, authLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.get('/csrf', (req, res) => {
  res.json({ success: true, data: { csrfToken: getCsrfToken(req) } });
});

router.post('/register', registerLimiter, validateRegistration, handleValidation, register);
router.post('/login', loginLimiter, validateLogin, handleValidation, login);
router.post('/logout', authLimiter, authenticateToken, logout);
router.get('/session', authLimiter, optionalAuth, getSession);
router.get('/me', authLimiter, authenticateToken, getMe);
router.put('/change-password', authLimiter, authenticateToken, validateChangePassword, handleValidation, changePassword);

export default router;
