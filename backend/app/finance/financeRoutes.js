import { Router } from 'express';
import {
  createCategory,
  createGoal,
  createRecurring,
  createTransaction,
  deleteCategory,
  deleteGoal,
  deleteRecurring,
  deleteTransaction,
  exportMonthlyCsv,
  getOverview,
  getTransactionById,
  getWallet,
  listCategories,
  listGoals,
  listRecurring,
  listTransactions,
  recordRecurringPayment,
  updateCategory,
  updateGoal,
  updateRecurring,
  updateTransaction,
  updateWallet,
  upsertFinanceBudget,
} from './financeController.js';
import { requireAuth } from '../auth/authMiddleware.js';
import { validateObjectId } from '../shared/validateObjectId.js';

const router = Router();

router.use(requireAuth);

// Overview & analytics
router.get('/overview', getOverview);
router.get('/export/csv', exportMonthlyCsv);

// Wallet (Online + Cash + Total)
router.get('/wallet', getWallet);
router.put('/wallet', updateWallet);

// Unified Transactions (Income & Expense ONLY)
router.get('/transactions', listTransactions);
router.post('/transactions', createTransaction);
router.get('/transactions/:id', validateObjectId('id'), getTransactionById);
router.put('/transactions/:id', validateObjectId('id'), updateTransaction);
router.delete('/transactions/:id', validateObjectId('id'), deleteTransaction);

// Monthly & Category Budgets
router.put('/budget', upsertFinanceBudget);

// Custom Categories
router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', validateObjectId('id'), updateCategory);
router.delete('/categories/:id', validateObjectId('id'), deleteCategory);

// Recurring Expenses
router.get('/recurring', listRecurring);
router.post('/recurring', createRecurring);
router.put('/recurring/:id', validateObjectId('id'), updateRecurring);
router.delete('/recurring/:id', validateObjectId('id'), deleteRecurring);
router.post('/recurring/:id/record', validateObjectId('id'), recordRecurringPayment);

// Savings Goals
router.get('/goals', listGoals);
router.post('/goals', createGoal);
router.put('/goals/:id', validateObjectId('id'), updateGoal);
router.delete('/goals/:id', validateObjectId('id'), deleteGoal);

export default router;
