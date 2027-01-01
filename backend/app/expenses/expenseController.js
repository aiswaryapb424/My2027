import { Expense, EXPENSE_CATEGORIES } from './Expense.js';
import { MonthlyBudget } from '../budgets/MonthlyBudget.js';
import { ApiError, asyncHandler } from '../shared/apiError.js';
import { getMonthBounds } from '../shared/dateUtils.js';

const parseExpenseDate = (value) => {
  if (!value) {
    throw new ApiError(400, 'Expense date is required.');
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, 'Please provide a valid date.');
  }
  return parsed;
};

export const listExpenses = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
  const year = req.query.year ? Number(req.query.year) : now.getFullYear();
  const { category } = req.query;

  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
    throw new ApiError(400, 'Invalid month or year.');
  }

  const { start, end } = getMonthBounds(year, month);
  const baseQuery = {
    userId: req.user._id,
    type: { $ne: 'income' },
    date: { $gte: start, $lte: end },
  };

  // All expenses for the month (for accurate monthly totals & category breakdown)
  const monthExpenses = await Expense.find(baseQuery).sort({ date: -1, createdAt: -1 }).lean();

  // Filtered expenses if category filter is applied
  const filteredExpenses =
    category && category !== 'All'
      ? monthExpenses.filter((e) => e.category === category)
      : monthExpenses;

  const totalSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const categoryTotalsMap = {};
  for (const exp of monthExpenses) {
    categoryTotalsMap[exp.category] = (categoryTotalsMap[exp.category] || 0) + exp.amount;
  }
  const categoryTotals = Object.entries(categoryTotalsMap)
    .map(([name, total]) => ({
      category: name,
      total: Number(total.toFixed(2)),
      percent: totalSpent > 0 ? Math.round((total / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const budget = await MonthlyBudget.findOne({
    userId: req.user._id,
    month,
    year,
  }).lean();

  const budgetAmount = budget ? budget.amount : null;
  const remainingBudget = budgetAmount !== null ? Number((budgetAmount - totalSpent).toFixed(2)) : null;

  res.status(200).json({
    success: true,
    data: {
      month,
      year,
      currency: req.user.preferences?.currency || 'INR',
      categories: EXPENSE_CATEGORIES,
      budget,
      summary: {
        budgetAmount,
        totalSpent: Number(totalSpent.toFixed(2)),
        remainingBudget,
        isOverBudget: remainingBudget !== null && remainingBudget < 0,
        usagePercent:
          budgetAmount && budgetAmount > 0 ? Math.round((totalSpent / budgetAmount) * 100) : null,
        expenseCount: monthExpenses.length,
      },
      categoryTotals,
      expenses: filteredExpenses,
    },
  });
});

export const createExpense = asyncHandler(async (req, res) => {
  const { title, amount, category, date, notes } = req.body;

  if (!title || !title.trim()) {
    throw new ApiError(400, 'Expense title is required.');
  }
  const parsedAmount = Number(amount);
  if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
    throw new ApiError(400, 'Amount must be a positive number.');
  }

  const parsedDate = parseExpenseDate(date);

  const expense = await Expense.create({
    userId: req.user._id,
    title: title.trim(),
    amount: Number(parsedAmount.toFixed(2)),
    category: category && String(category).trim() ? String(category).trim() : 'Other',
    date: parsedDate,
    notes: notes ? String(notes).trim() : '',
  });

  res.status(201).json({
    success: true,
    message: 'Expense recorded.',
    data: { expense },
  });
});

export const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }
  res.status(200).json({
    success: true,
    data: { expense },
  });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }

  const { title, amount, category, date, notes } = req.body;

  if (title !== undefined) {
    if (!String(title).trim()) {
      throw new ApiError(400, 'Expense title cannot be empty.');
    }
    expense.title = String(title).trim();
  }
  if (amount !== undefined) {
    const parsedAmount = Number(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      throw new ApiError(400, 'Amount must be a positive number.');
    }
    expense.amount = Number(parsedAmount.toFixed(2));
  }
  if (category !== undefined) {
    expense.category = String(category).trim() || 'Other';
  }
  if (date !== undefined) {
    expense.date = parseExpenseDate(date);
  }
  if (notes !== undefined) {
    expense.notes = String(notes).trim();
  }

  await expense.save();

  res.status(200).json({
    success: true,
    message: 'Expense updated.',
    data: { expense },
  });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Expense deleted.',
  });
});
