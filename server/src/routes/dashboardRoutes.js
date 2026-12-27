import { Router } from 'express';
import { getSummary, searchDashboard } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', getSummary);
router.get('/search', searchDashboard);

export default router;
