import { Router } from 'express';
import {
  createHabit,
  deleteHabit,
  getHabitById,
  getHabitCompletions,
  listHabits,
  toggleHabitCompletion,
  updateHabit,
} from '../controllers/habitController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', listHabits);
router.post('/', createHabit);
router.get('/:id', validateObjectId('id'), getHabitById);
router.put('/:id', validateObjectId('id'), updateHabit);
router.delete('/:id', validateObjectId('id'), deleteHabit);
router.post('/:id/completions', validateObjectId('id'), toggleHabitCompletion);
router.get('/:id/completions', validateObjectId('id'), getHabitCompletions);

export default router;
