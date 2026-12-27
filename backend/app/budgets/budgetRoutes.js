import { Router } from 'express';
import {
  getBudgets,
  updateBudgetById,
  upsertBudget,
} from './budgetController.js';
import { requireAuth } from '../auth/authMiddleware.js';
import { validateObjectId } from '../shared/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', getBudgets);
router.post('/', upsertBudget);
router.put('/:id', validateObjectId('id'), updateBudgetById);

export default router;
