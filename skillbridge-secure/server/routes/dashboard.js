import { Router } from 'express';
import { getStats, getRecentActivity, getNotifications, getNotificationCount, markRead, markAllRead, getProgressData } from '../controllers/dashboardController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getStats);
router.get('/activity', getRecentActivity);
router.get('/notifications/count', getNotificationCount);
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markRead);
router.put('/notifications/read-all', markAllRead);
router.get('/progress', getProgressData);

export default router;
