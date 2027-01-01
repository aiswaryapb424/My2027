import {
  ONLINE_PAYMENT_CHANNELS,
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
  Transaction,
  fromPaise,
  toPaise,
} from '../expenses/Expense.js';
import { MonthlyBudget } from '../budgets/MonthlyBudget.js';
import { Wallet } from './Wallet.js';
import { FinanceCategory } from './FinanceCategory.js';
import { RecurringExpense } from './RecurringExpense.js';
import { SavingsGoal } from './SavingsGoal.js';
import {
  computeWalletBalances,
  getFinanceOverview,
  getOrCreateWallet,
  getUserCategories,
} from './financeService.js';
import { ApiError, asyncHandler } from '../shared/apiError.js';
import { getMonthBounds } from '../shared/dateUtils.js';

const parseDateInput = (value, fieldLabel = 'Date') => {
  if (!value) {
    throw new ApiError(400, `${fieldLabel} is required.`);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `Please provide a valid ${fieldLabel.toLowerCase()}.`);
  }
  return parsed;
};

const parsePositiveAmountPaise = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) {
    throw new ApiError(400, 'Amount must be a positive number.');
  }
  const paise = toPaise(num);
  if (paise < 1) {
    throw new ApiError(400, 'Amount must be at least 0.01.');
  }
  return paise;
};

const parseNonNegativePaise = (amount, label = 'Amount') => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) {
    throw new ApiError(400, `${label} must be a non-negative number.`);
  }
  return toPaise(num);
};

const normalizeTxForResponse = (tx) => {
  const obj = typeof tx.toObject === 'function' ? tx.toObject() : tx;
  return {
    ...obj,
    type: obj.type === 'income' ? 'income' : 'expense',
    paymentMethod: obj.paymentMethod === 'cash' ? 'cash' : 'online',
    amount: fromPaise(typeof obj.amountPaise === 'number' ? obj.amountPaise : toPaise(obj.amount)),
  };
};

// 1. OVERVIEW & ANALYTICS
export const getOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
  const year = req.query.year ? Number(req.query.year) : now.getFullYear();

  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
    throw new ApiError(400, 'Valid month (1-12) and year are required.');
  }

  const data = await getFinanceOverview(req.user, month, year);
  res.status(200).json({ success: true, data });
});

// 2. WALLET SETTINGS
export const getWallet = asyncHandler(async (req, res) => {
  const wallet = await computeWalletBalances(req.user._id);
  res.status(200).json({ success: true, data: { wallet } });
});

export const updateWallet = asyncHandler(async (req, res) => {
  const { openingOnline, openingCash, onlineMethods, defaultOnlineChannel } = req.body;
  const walletDoc = await getOrCreateWallet(req.user._id);

  if (openingOnline !== undefined) {
    walletDoc.openingOnlinePaise = parseNonNegativePaise(openingOnline, 'Opening online balance');
  }
  if (openingCash !== undefined) {
    walletDoc.openingCashPaise = parseNonNegativePaise(openingCash, 'Opening cash balance');
  }
  if (Array.isArray(onlineMethods)) {
    const cleaned = onlineMethods
      .map((m) => String(m).trim())
      .filter(Boolean)
      .slice(0, 10);
    walletDoc.onlineMethods = cleaned.length > 0 ? cleaned : [...ONLINE_PAYMENT_CHANNELS];
  }
  if (defaultOnlineChannel !== undefined) {
    walletDoc.defaultOnlineChannel = String(defaultOnlineChannel).trim() || 'UPI';
  }

  await walletDoc.save();
  const wallet = await computeWalletBalances(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Wallet settings updated.',
    data: { wallet },
  });
});

// 3. UNIFIED TRANSACTIONS (STRICTLY INCOME & EXPENSE ONLY — NO TRANSFERS)
export const listTransactions = asyncHandler(async (req, res) => {
  const {
    month,
    year,
    type,
    paymentMethod,
    category,
    search,
    sortBy = 'date',
    sortOrder = 'desc',
    page = '1',
    limit = '15',
  } = req.query;

  const query = { userId: req.user._id };

  if (month && year) {
    const m = Number(month);
    const y = Number(year);
    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y)) {
      throw new ApiError(400, 'Invalid month or year.');
    }
    const { start, end } = getMonthBounds(y, m);
    query.date = { $gte: start, $lte: end };
  }

  if (type && type !== 'all') {
    if (!TRANSACTION_TYPES.includes(type)) {
      throw new ApiError(400, 'Only income and expense transaction types are supported.');
    }
    if (type === 'expense') {
      query.$or = [{ type: 'expense' }, { type: { $exists: false } }];
    } else {
      query.type = 'income';
    }
  }

  if (paymentMethod && paymentMethod !== 'all') {
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw new ApiError(400, 'Payment method must be online or cash.');
    }
    if (paymentMethod === 'online') {
      query.$and = [
        ...(query.$and || []),
        { $or: [{ paymentMethod: 'online' }, { paymentMethod: { $exists: false } }] },
      ];
    } else {
      query.paymentMethod = 'cash';
    }
  }

  if (category && category !== 'All') {
    query.category = category;
  }

  if (search && String(search).trim()) {
    const escaped = String(search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$and = [
      ...(query.$and || []),
      { $or: [{ title: regex }, { notes: regex }, { reference: regex }, { category: regex }] },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
  const dir = sortOrder === 'asc' ? 1 : -1;
  const sortObj =
    sortBy === 'amount'
      ? { amountPaise: dir, amount: dir, date: -1 }
      : { date: dir, createdAt: dir };

  const [totalCount, items] = await Promise.all([
    Transaction.countDocuments(query),
    Transaction.find(query)
      .sort(sortObj)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      transactions: items.map(normalizeTxForResponse),
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    },
  });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const {
    title,
    type,
    amount,
    paymentMethod,
    paymentChannel,
    category,
    date,
    notes,
    reference,
    idempotencyKey,
  } = req.body;

  if (!TRANSACTION_TYPES.includes(type)) {
    throw new ApiError(400, 'Invalid transaction type. Only income and expense are permitted.');
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new ApiError(400, 'Payment method must be either online or cash.');
  }
  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Transaction title is required.');
  }

  const amountPaise = parsePositiveAmountPaise(amount);
  const parsedDate = parseDateInput(date, 'Transaction date');

  // Prevent accidental duplicate submission via idempotency key
  const cleanedKey = idempotencyKey ? String(idempotencyKey).trim() : undefined;
  if (cleanedKey) {
    const existing = await Transaction.findOne({
      userId: req.user._id,
      idempotencyKey: cleanedKey,
    }).lean();
    if (existing) {
      const wallet = await computeWalletBalances(req.user._id);
      return res.status(200).json({
        success: true,
        message: 'Transaction already recorded.',
        data: { transaction: normalizeTxForResponse(existing), wallet },
      });
    }
  }

  const transaction = await Transaction.create({
    userId: req.user._id,
    title: String(title).trim(),
    type,
    amount: fromPaise(amountPaise),
    amountPaise,
    paymentMethod,
    paymentChannel:
      paymentMethod === 'online' ? String(paymentChannel || 'UPI').trim() : '',
    category:
      category && String(category).trim()
        ? String(category).trim()
        : type === 'income'
          ? 'Other Income'
          : 'Other',
    date: parsedDate,
    notes: notes ? String(notes).trim() : '',
    reference: reference ? String(reference).trim() : '',
    idempotencyKey: cleanedKey,
  });

  const wallet = await computeWalletBalances(req.user._id);

  res.status(201).json({
    success: true,
    message: type === 'income' ? 'Income recorded.' : 'Expense recorded.',
    data: {
      transaction: normalizeTxForResponse(transaction),
      wallet,
    },
  });
});

export const getTransactionById = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOne({ _id: req.params.id, userId: req.user._id }).lean();
  if (!tx) {
    throw new ApiError(404, 'Transaction not found.');
  }
  res.status(200).json({
    success: true,
    data: { transaction: normalizeTxForResponse(tx) },
  });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
  if (!tx) {
    throw new ApiError(404, 'Transaction not found.');
  }

  const {
    title,
    type,
    amount,
    paymentMethod,
    paymentChannel,
    category,
    date,
    notes,
    reference,
  } = req.body;

  if (type !== undefined) {
    if (!TRANSACTION_TYPES.includes(type)) {
      throw new ApiError(400, 'Invalid transaction type. Only income and expense are permitted.');
    }
    tx.type = type;
  }
  if (paymentMethod !== undefined) {
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw new ApiError(400, 'Payment method must be either online or cash.');
    }
    tx.paymentMethod = paymentMethod;
  }
  if (paymentChannel !== undefined) {
    tx.paymentChannel =
      tx.paymentMethod === 'online' ? String(paymentChannel).trim() : '';
  }
  if (title !== undefined) {
    if (!String(title).trim()) {
      throw new ApiError(400, 'Transaction title cannot be empty.');
    }
    tx.title = String(title).trim();
  }
  if (amount !== undefined) {
    const amountPaise = parsePositiveAmountPaise(amount);
    tx.amountPaise = amountPaise;
    tx.amount = fromPaise(amountPaise);
  }
  if (category !== undefined) {
    tx.category = String(category).trim() || (tx.type === 'income' ? 'Other Income' : 'Other');
  }
  if (date !== undefined) {
    tx.date = parseDateInput(date, 'Transaction date');
  }
  if (notes !== undefined) {
    tx.notes = String(notes).trim();
  }
  if (reference !== undefined) {
    tx.reference = String(reference).trim();
  }

  await tx.save();
  const wallet = await computeWalletBalances(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Transaction updated.',
    data: {
      transaction: normalizeTxForResponse(tx),
      wallet,
    },
  });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const deleted = await Transaction.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Transaction not found.');
  }

  const wallet = await computeWalletBalances(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Transaction deleted.',
    data: { wallet },
  });
});

// 4. MONTHLY & CATEGORY BUDGETS
export const upsertFinanceBudget = asyncHandler(async (req, res) => {
  const { month, year, amount, currency, categoryLimits } = req.body;
  const m = Number(month);
  const y = Number(year);

  if (!Number.isInteger(m) || m < 1 || m > 12) {
    throw new ApiError(400, 'Month must be between 1 and 12.');
  }
  if (!Number.isInteger(y) || y < 2000 || y > 2100) {
    throw new ApiError(400, 'Please provide a valid year.');
  }

  const updateFields = {
    currency: currency || req.user.preferences?.currency || 'INR',
  };

  if (amount !== undefined && amount !== null && amount !== '') {
    const amountPaise = parseNonNegativePaise(amount, 'Budget amount');
    updateFields.amountPaise = amountPaise;
    updateFields.amount = fromPaise(amountPaise);
  }

  if (Array.isArray(categoryLimits)) {
    const seen = new Set();
    updateFields.categoryLimits = categoryLimits
      .filter((item) => item && String(item.category || '').trim() && Number(item.limit) > 0)
      .reduce((acc, item) => {
        const cat = String(item.category).trim();
        const key = cat.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          const limitPaise = parseNonNegativePaise(item.limit, `Limit for ${cat}`);
          acc.push({ category: cat, limitPaise, limit: fromPaise(limitPaise) });
        }
        return acc;
      }, []);
  }

  const existing = await MonthlyBudget.findOne({ userId: req.user._id, month: m, year: y });
  if (!existing && updateFields.amount === undefined) {
    updateFields.amount = 0;
    updateFields.amountPaise = 0;
  }

  const budget = await MonthlyBudget.findOneAndUpdate(
    { userId: req.user._id, month: m, year: y },
    { $set: updateFields },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Budget settings saved.',
    data: { budget },
  });
});

// 5. CUSTOM CATEGORIES
export const listCategories = asyncHandler(async (req, res) => {
  const categories = await getUserCategories(req.user._id);
  res.status(200).json({ success: true, data: { categories } });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, type } = req.body;
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Category name is required.');
  }
  if (!TRANSACTION_TYPES.includes(type)) {
    throw new ApiError(400, 'Category type must be income or expense.');
  }

  const trimmed = String(name).trim();
  const existing = await FinanceCategory.findOne({
    userId: req.user._id,
    type,
    nameLower: trimmed.toLowerCase(),
  });
  if (existing) {
    throw new ApiError(409, 'This custom category already exists.');
  }

  const category = await FinanceCategory.create({
    userId: req.user._id,
    name: trimmed,
    nameLower: trimmed.toLowerCase(),
    type,
  });

  const categories = await getUserCategories(req.user._id);
  res.status(201).json({
    success: true,
    message: 'Custom category created.',
    data: { category, categories },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await FinanceCategory.findOne({ _id: req.params.id, userId: req.user._id });
  if (!category) {
    throw new ApiError(404, 'Custom category not found.');
  }
  const { name } = req.body;
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Category name is required.');
  }
  category.name = String(name).trim();
  category.nameLower = category.name.toLowerCase();
  await category.save();

  const categories = await getUserCategories(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Category updated.',
    data: { category, categories },
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const deleted = await FinanceCategory.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Custom category not found.');
  }
  const categories = await getUserCategories(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Custom category deleted.',
    data: { categories },
  });
});

// 6. RECURRING EXPENSES
export const listRecurring = asyncHandler(async (req, res) => {
  const recurring = await RecurringExpense.find({ userId: req.user._id })
    .sort({ nextDueDate: 1 })
    .lean();
  res.status(200).json({ success: true, data: { recurring } });
});

export const createRecurring = asyncHandler(async (req, res) => {
  const { title, amount, category, paymentMethod, paymentChannel, frequency, nextDueDate, notes } =
    req.body;
  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Recurring expense title is required.');
  }
  const amountPaise = parsePositiveAmountPaise(amount);
  const due = parseDateInput(nextDueDate, 'Next due date');
  const method = PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : 'online';

  const recurring = await RecurringExpense.create({
    userId: req.user._id,
    title: String(title).trim(),
    amount: fromPaise(amountPaise),
    amountPaise,
    category: category ? String(category).trim() : 'Subscriptions',
    paymentMethod: method,
    paymentChannel: method === 'online' ? String(paymentChannel || 'UPI').trim() : '',
    frequency: ['monthly', 'weekly', 'yearly'].includes(frequency) ? frequency : 'monthly',
    dueDay: due.getDate(),
    nextDueDate: due,
    notes: notes ? String(notes).trim() : '',
  });

  res.status(201).json({
    success: true,
    message: 'Recurring expense added.',
    data: { recurring },
  });
});

export const updateRecurring = asyncHandler(async (req, res) => {
  const rec = await RecurringExpense.findOne({ _id: req.params.id, userId: req.user._id });
  if (!rec) {
    throw new ApiError(404, 'Recurring expense not found.');
  }
  const {
    title,
    amount,
    category,
    paymentMethod,
    paymentChannel,
    frequency,
    nextDueDate,
    notes,
    isActive,
  } = req.body;

  if (title !== undefined) rec.title = String(title).trim();
  if (amount !== undefined) {
    rec.amountPaise = parsePositiveAmountPaise(amount);
    rec.amount = fromPaise(rec.amountPaise);
  }
  if (category !== undefined) rec.category = String(category).trim();
  if (paymentMethod !== undefined && PAYMENT_METHODS.includes(paymentMethod)) {
    rec.paymentMethod = paymentMethod;
  }
  if (paymentChannel !== undefined) {
    rec.paymentChannel = rec.paymentMethod === 'online' ? String(paymentChannel).trim() : '';
  }
  if (frequency !== undefined && ['monthly', 'weekly', 'yearly'].includes(frequency)) {
    rec.frequency = frequency;
  }
  if (nextDueDate !== undefined) {
    rec.nextDueDate = parseDateInput(nextDueDate, 'Next due date');
    rec.dueDay = rec.nextDueDate.getDate();
  }
  if (notes !== undefined) rec.notes = String(notes).trim();
  if (isActive !== undefined) rec.isActive = Boolean(isActive);

  await rec.save();
  res.status(200).json({ success: true, message: 'Recurring expense updated.', data: { recurring: rec } });
});

export const deleteRecurring = asyncHandler(async (req, res) => {
  const deleted = await RecurringExpense.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Recurring expense not found.');
  }
  res.status(200).json({ success: true, message: 'Recurring expense removed.' });
});

export const recordRecurringPayment = asyncHandler(async (req, res) => {
  const rec = await RecurringExpense.findOne({ _id: req.params.id, userId: req.user._id });
  if (!rec) {
    throw new ApiError(404, 'Recurring expense not found.');
  }

  const now = new Date();
  const tx = await Transaction.create({
    userId: req.user._id,
    title: rec.title,
    type: 'expense',
    amount: rec.amount,
    amountPaise: rec.amountPaise || toPaise(rec.amount),
    paymentMethod: rec.paymentMethod || 'online',
    paymentChannel: rec.paymentMethod === 'online' ? rec.paymentChannel || 'UPI' : '',
    category: rec.category || 'Subscriptions',
    date: now,
    notes: rec.notes || 'Recorded from recurring expense',
    isRecurring: true,
  });

  // Advance nextDueDate according to frequency
  const next = new Date(rec.nextDueDate);
  if (rec.frequency === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (rec.frequency === 'yearly') {
    next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  rec.lastPaidDate = now;
  rec.nextDueDate = next;
  await rec.save();

  const wallet = await computeWalletBalances(req.user._id);
  res.status(201).json({
    success: true,
    message: `"${rec.title}" recorded as an expense.`,
    data: { transaction: normalizeTxForResponse(tx), recurring: rec, wallet },
  });
});

// 7. SAVINGS GOALS (kept separate from wallet balances)
export const listGoals = asyncHandler(async (req, res) => {
  const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, data: { goals } });
});

export const createGoal = asyncHandler(async (req, res) => {
  const { title, targetAmount, currentAmount, targetDate, notes } = req.body;
  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Goal title is required.');
  }
  const targetPaise = parsePositiveAmountPaise(targetAmount);
  const currentPaise =
    currentAmount !== undefined && currentAmount !== ''
      ? parseNonNegativePaise(currentAmount, 'Saved amount')
      : 0;

  const goal = await SavingsGoal.create({
    userId: req.user._id,
    title: String(title).trim(),
    targetAmount: fromPaise(targetPaise),
    targetPaise,
    currentAmount: fromPaise(currentPaise),
    currentPaise,
    targetDate: targetDate ? parseDateInput(targetDate, 'Target date') : null,
    notes: notes ? String(notes).trim() : '',
  });

  res.status(201).json({ success: true, message: 'Savings goal created.', data: { goal } });
});

export const updateGoal = asyncHandler(async (req, res) => {
  const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
  if (!goal) {
    throw new ApiError(404, 'Savings goal not found.');
  }

  const { title, targetAmount, currentAmount, addAmount, targetDate, notes } = req.body;
  if (title !== undefined) goal.title = String(title).trim();
  if (targetAmount !== undefined) {
    goal.targetPaise = parsePositiveAmountPaise(targetAmount);
    goal.targetAmount = fromPaise(goal.targetPaise);
  }
  if (currentAmount !== undefined) {
    goal.currentPaise = parseNonNegativePaise(currentAmount, 'Saved amount');
    goal.currentAmount = fromPaise(goal.currentPaise);
  }
  if (addAmount !== undefined) {
    const deltaPaise = parsePositiveAmountPaise(addAmount);
    goal.currentPaise = (goal.currentPaise || 0) + deltaPaise;
    goal.currentAmount = fromPaise(goal.currentPaise);
  }
  if (targetDate !== undefined) {
    goal.targetDate = targetDate ? parseDateInput(targetDate, 'Target date') : null;
  }
  if (notes !== undefined) goal.notes = String(notes).trim();

  await goal.save();
  res.status(200).json({ success: true, message: 'Savings goal updated.', data: { goal } });
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const deleted = await SavingsGoal.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Savings goal not found.');
  }
  res.status(200).json({ success: true, message: 'Savings goal deleted.' });
});

// 8. CSV REPORT EXPORT
const csvEscape = (val) => {
  const str = String(val ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportMonthlyCsv = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
  const year = req.query.year ? Number(req.query.year) : now.getFullYear();

  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
    throw new ApiError(400, 'Valid month and year are required.');
  }

  const { start, end } = getMonthBounds(year, month);
  const [overview, txs] = await Promise.all([
    getFinanceOverview(req.user, month, year),
    Transaction.find({ userId: req.user._id, date: { $gte: start, $lte: end } })
      .sort({ date: -1, createdAt: -1 })
      .lean(),
  ]);

  const lines = [
    `Elevate'27 Monthly Financial Report,${year}-${String(month).padStart(2, '0')}`,
    `Total Income,${overview.summary.totalIncome}`,
    `Total Expenses,${overview.summary.totalExpenses}`,
    `Net Cash Flow,${overview.summary.netCashFlow}`,
    `Savings Rate,${overview.summary.savingsRate !== null ? `${overview.summary.savingsRate}%` : 'N/A'}`,
    `Online Expenses,${overview.analytics.paymentMethods.onlineExpenses}`,
    `Cash Expenses,${overview.analytics.paymentMethods.cashExpenses}`,
    `Monthly Budget,${overview.budget.budgetAmount ?? 'Not Set'}`,
    '',
    'Date,Title,Type,Category,Payment Method,Channel,Amount,Reference,Notes',
  ];

  for (const raw of txs) {
    const tx = normalizeTxForResponse(raw);
    const dateStr = new Date(tx.date).toISOString().slice(0, 10);
    lines.push(
      [
        dateStr,
        tx.title,
        tx.type,
        tx.category,
        tx.paymentMethod,
        tx.paymentChannel || '',
        tx.amount,
        tx.reference || '',
        tx.notes || '',
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  const filename = `elevate27-finance-${year}-${String(month).padStart(2, '0')}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(lines.join('\n'));
});
