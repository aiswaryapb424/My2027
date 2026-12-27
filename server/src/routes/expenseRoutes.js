import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', listExpenses);
router.post('/', createExpense);
router.get('/:id', validateObjectId('id'), getExpenseById);
router.put('/:id', validateObjectId('id'), updateExpense);
router.delete('/:id', validateObjectId('id'), deleteExpense);

export default router;
