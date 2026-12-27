import { Router } from 'express';
import { getMe, login, logout, register } from './authController.js';
import { requireAuth } from './authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
