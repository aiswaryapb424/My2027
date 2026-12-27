import { Router } from 'express';
import {
  getBudgets,
  updateBudgetById,
  upsertBudget,
} from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', getBudgets);
router.post('/', upsertBudget);
router.put('/:id', validateObjectId('id'), updateBudgetById);

export default router;
