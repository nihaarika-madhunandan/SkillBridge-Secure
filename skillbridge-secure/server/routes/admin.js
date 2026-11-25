import { Router } from 'express';
import { getAllUsers, deleteUser, getAllCertificates, approveCertificate, getAnalytics, getCyberLabReports } from '../controllers/adminController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { validateIdParam, validatePagination, handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(authenticateToken);
router.use(requireAdmin);

router.get('/users', validatePagination, handleValidation, getAllUsers);
router.delete('/users/:id', validateIdParam, handleValidation, deleteUser);
router.get('/certificates', validatePagination, handleValidation, getAllCertificates);
router.put('/certificates/:id', validateIdParam, handleValidation, approveCertificate);
router.get('/analytics', getAnalytics);
router.get('/cyberlab-reports', getCyberLabReports);

export default router;
