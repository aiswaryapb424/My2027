import { Router } from 'express';
import { getProfile, updateProfile } from './profileController.js';
import { requireAuth } from '../auth/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', getProfile);
router.put('/', updateProfile);

export default router;
