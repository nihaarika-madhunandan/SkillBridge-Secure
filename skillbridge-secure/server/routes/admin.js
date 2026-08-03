import { Router } from 'express';
import { getAllUsers, deleteUser, getAllCertificates, approveCertificate, getAnalytics, getCyberLabReports } from '../controllers/adminController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);
router.use(requireAdmin);

router.get('/users', getAllUsers);
router.delete('/users/:id', deleteUser);
router.get('/certificates', getAllCertificates);
router.put('/certificates/:id', approveCertificate);
router.get('/analytics', getAnalytics);
router.get('/cyberlab-reports', getCyberLabReports);

export default router;
