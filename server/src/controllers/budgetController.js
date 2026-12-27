import { MonthlyBudget } from '../models/MonthlyBudget.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const getBudgets = asyncHandler(async (req, res) => {
  const { month, year } = req.query;
  const query = { userId: req.user._id };

  if (month && year) {
    const m = Number(month);
    const y = Number(year);
    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y)) {
      throw new ApiError(400, 'Valid month (1-12) and year are required.');
    }
    const budget = await MonthlyBudget.findOne({ userId: req.user._id, month: m, year: y });
    return res.status(200).json({
      success: true,
      data: { budget: budget || null },
    });
  }

  const budgets = await MonthlyBudget.find(query).sort({ year: -1, month: -1 });
  return res.status(200).json({
    success: true,
    data: { budgets },
  });
});

export const upsertBudget = asyncHandler(async (req, res) => {
  const { month, year, amount, currency } = req.body;
  const m = Number(month);
  const y = Number(year);
  const amt = Number(amount);

  if (!Number.isInteger(m) || m < 1 || m > 12) {
    throw new ApiError(400, 'Month must be between 1 and 12.');
  }
  if (!Number.isInteger(y) || y < 2000 || y > 2100) {
    throw new ApiError(400, 'Please provide a valid year.');
  }
  if (Number.isNaN(amt) || amt < 0) {
    throw new ApiError(400, 'Budget amount must be a non-negative number.');
  }

  const budget = await MonthlyBudget.findOneAndUpdate(
    { userId: req.user._id, month: m, year: y },
    {
      $set: {
        amount: amt,
        currency: currency || req.user.preferences?.currency || 'INR',
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Monthly budget saved.',
    data: { budget },
  });
});

export const updateBudgetById = asyncHandler(async (req, res) => {
  const budget = await MonthlyBudget.findOne({ _id: req.params.id, userId: req.user._id });
  if (!budget) {
    throw new ApiError(404, 'Budget record not found.');
  }

  const { amount, currency } = req.body;
  if (amount !== undefined) {
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt < 0) {
      throw new ApiError(400, 'Budget amount must be a non-negative number.');
    }
    budget.amount = amt;
  }
  if (currency !== undefined) {
    budget.currency = currency;
  }

  await budget.save();

  res.status(200).json({
    success: true,
    message: 'Monthly budget updated.',
    data: { budget },
  });
});
