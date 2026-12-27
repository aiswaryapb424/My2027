import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  listExpenses,
  updateExpense,
} from './expenseController.js';
import { requireAuth } from '../auth/authMiddleware.js';
import { validateObjectId } from '../shared/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', listExpenses);
router.post('/', createExpense);
router.get('/:id', validateObjectId('id'), getExpenseById);
router.put('/:id', validateObjectId('id'), updateExpense);
router.delete('/:id', validateObjectId('id'), deleteExpense);

export default router;
