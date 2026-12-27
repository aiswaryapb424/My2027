import { Router } from 'express';
import { getWaterIntake, updateWaterIntake } from '../controllers/waterIntakeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', getWaterIntake);
router.post('/', updateWaterIntake);
router.put('/', updateWaterIntake);

export default router;
