import { Router } from 'express';
import { getSummary, searchDashboard } from './dashboardController.js';
import { requireAuth } from '../auth/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', getSummary);
router.get('/search', searchDashboard);

export default router;
