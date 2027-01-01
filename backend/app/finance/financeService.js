import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ONLINE_PAYMENT_CHANNELS,
  Transaction,
  fromPaise,
  toPaise,
} from '../expenses/Expense.js';
import { MonthlyBudget } from '../budgets/MonthlyBudget.js';
import { Wallet } from './Wallet.js';
import { FinanceCategory } from './FinanceCategory.js';
import { RecurringExpense } from './RecurringExpense.js';
import { SavingsGoal } from './SavingsGoal.js';
import { getMonthBounds } from '../shared/dateUtils.js';

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const getTxPaise = (tx) => {
  if (typeof tx.amountPaise === 'number' && Number.isFinite(tx.amountPaise)) {
    return Math.round(tx.amountPaise);
  }
  return toPaise(tx.amount || 0);
};

const getTxType = (tx) => (tx.type === 'income' ? 'income' : 'expense');
const getTxMethod = (tx) => (tx.paymentMethod === 'cash' ? 'cash' : 'online');

const getPreviousMonthYear = (month, year) => {
  if (month === 1) return { month: 12, year: year - 1 };
  return { month: month - 1, year };
};

const getBudgetWarningLevel = (usagePercent) => {
  if (usagePercent === null || usagePercent === undefined) return 'none';
  if (usagePercent >= 100) return 'over_100';
  if (usagePercent >= 90) return 'warning_90';
  if (usagePercent >= 80) return 'warning_80';
  return 'on_track';
};

export const getOrCreateWallet = async (userId) => {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = await Wallet.create({
      userId,
      openingOnlinePaise: 0,
      openingCashPaise: 0,
      onlineMethods: [...ONLINE_PAYMENT_CHANNELS],
      defaultOnlineChannel: 'UPI',
    });
  }
  return wallet;
};

/**
 * Source-of-truth balance computation:
 * Online Balance = Opening Online + All Online Income - All Online Expenses
 * Cash Balance   = Opening Cash   + All Cash Income   - All Cash Expenses
 * Total Balance  = Online Balance + Cash Balance
 */
export const computeWalletBalances = async (userId, refMonth = null, refYear = null) => {
  const now = new Date();
  const targetMonth = refMonth || now.getMonth() + 1;
  const targetYear = refYear || now.getFullYear();
  const { start: monthStart, end: monthEnd } = getMonthBounds(targetYear, targetMonth);

  const [wallet, allTxs] = await Promise.all([
    getOrCreateWallet(userId),
    Transaction.find({ userId })
      .select('type paymentMethod amount amountPaise date')
      .lean(),
  ]);

  let onlineIncomePaise = 0;
  let onlineExpensePaise = 0;
  let cashIncomePaise = 0;
  let cashExpensePaise = 0;

  let monthOnlineDeltaPaise = 0;
  let monthCashDeltaPaise = 0;

  for (const tx of allTxs) {
    const paise = getTxPaise(tx);
    const type = getTxType(tx);
    const method = getTxMethod(tx);
    const inTargetMonth = tx.date >= monthStart && tx.date <= monthEnd;

    if (method === 'online') {
      if (type === 'income') {
        onlineIncomePaise += paise;
        if (inTargetMonth) monthOnlineDeltaPaise += paise;
      } else {
        onlineExpensePaise += paise;
        if (inTargetMonth) monthOnlineDeltaPaise -= paise;
      }
    } else if (type === 'income') {
      cashIncomePaise += paise;
      if (inTargetMonth) monthCashDeltaPaise += paise;
    } else {
      cashExpensePaise += paise;
      if (inTargetMonth) monthCashDeltaPaise -= paise;
    }
  }

  const openingOnlinePaise = Math.round(wallet.openingOnlinePaise || 0);
  const openingCashPaise = Math.round(wallet.openingCashPaise || 0);
  const currentOnlinePaise = openingOnlinePaise + onlineIncomePaise - onlineExpensePaise;
  const currentCashPaise = openingCashPaise + cashIncomePaise - cashExpensePaise;
  const totalAvailablePaise = currentOnlinePaise + currentCashPaise;

  return {
    openingOnline: fromPaise(openingOnlinePaise),
    openingCash: fromPaise(openingCashPaise),
    onlineBalance: fromPaise(currentOnlinePaise),
    cashBalance: fromPaise(currentCashPaise),
    totalBalance: fromPaise(totalAvailablePaise),
    monthDelta: {
      online: fromPaise(monthOnlineDeltaPaise),
      cash: fromPaise(monthCashDeltaPaise),
      total: fromPaise(monthOnlineDeltaPaise + monthCashDeltaPaise),
    },
    onlineMethods:
      wallet.onlineMethods?.length > 0 ? wallet.onlineMethods : [...ONLINE_PAYMENT_CHANNELS],
    defaultOnlineChannel: wallet.defaultOnlineChannel || 'UPI',
    updatedAt: wallet.updatedAt,
  };
};

export const getUserCategories = async (userId) => {
  const custom = await FinanceCategory.find({ userId }).sort({ name: 1 }).lean();
  const customExpense = custom.filter((c) => c.type === 'expense');
  const customIncome = custom.filter((c) => c.type === 'income');

  const mergeUnique = (predefined, customList) => {
    const seen = new Set(predefined.map((n) => n.toLowerCase()));
    const merged = [...predefined];
    for (const c of customList) {
      if (!seen.has(c.name.toLowerCase())) {
        seen.add(c.name.toLowerCase());
        merged.push(c.name);
      }
    }
    return merged;
  };

  return {
    expense: mergeUnique(EXPENSE_CATEGORIES, customExpense),
    income: mergeUnique(INCOME_CATEGORIES, customIncome),
    custom,
  };
};

/**
 * Rule-based financial insights engine (structured for optional AI insights later).
 * Strictly derived from real user records — never produces fake or random entries.
 */
export const generateFinancialInsights = ({
  totalIncomePaise,
  totalExpensePaise,
  prevIncomePaise,
  prevExpensePaise,
  netCashFlowPaise,
  savingsRate,
  prevSavingsRate,
  categoryBreakdown,
  prevCategoryMap,
  budgetUsagePercent,
  budgetAmountPaise,
  paymentMethods,
  currencySymbol = '₹',
}) => {
  const insights = [];
  const fmt = (paise) =>
    `${currencySymbol}${Math.round(Math.abs(paise) / 100).toLocaleString('en-IN')}`;

  if (totalIncomePaise === 0 && totalExpensePaise === 0) {
    return insights;
  }

  // 1. Highest spending category
  if (categoryBreakdown.length > 0) {
    const top = categoryBreakdown[0];
    insights.push({
      id: 'highest-category',
      tone: 'neutral',
      text: `${top.category} is your highest spending category this month (${fmt(toPaise(top.total))}, ${top.percent}% of expenses).`,
    });
  }

  // 2. Budget threshold warnings (80%, 90%, 100%)
  if (budgetAmountPaise !== null && budgetAmountPaise > 0 && budgetUsagePercent !== null) {
    if (budgetUsagePercent >= 100) {
      insights.push({
        id: 'budget-over',
        tone: 'danger',
        text: `You have exceeded 100% of your monthly budget (${budgetUsagePercent}% used).`,
      });
    } else if (budgetUsagePercent >= 90) {
      insights.push({
        id: 'budget-90',
        tone: 'warning',
        text: `You have crossed 90% of your monthly budget (${budgetUsagePercent}% used).`,
      });
    } else if (budgetUsagePercent >= 80) {
      insights.push({
        id: 'budget-80',
        tone: 'warning',
        text: `You have crossed 80% of your monthly budget (${budgetUsagePercent}% used).`,
      });
    }
  }

  // 3. Month-over-month spending comparison
  if (prevExpensePaise > 0 && totalExpensePaise > 0) {
    const diffPercent = Math.round(
      ((totalExpensePaise - prevExpensePaise) / prevExpensePaise) * 100
    );
    if (diffPercent > 0) {
      insights.push({
        id: 'mom-expense-up',
        tone: 'warning',
        text: `Your expenses are ${diffPercent}% higher compared with last month.`,
      });
    } else if (diffPercent < 0) {
      insights.push({
        id: 'mom-expense-down',
        tone: 'positive',
        text: `You spent ${Math.abs(diffPercent)}% less this month compared with last month.`,
      });
    }
  }

  // 4. Category increase compared with last month
  let largestJump = null;
  for (const cat of categoryBreakdown) {
    const prevPaise = prevCategoryMap[cat.category] || 0;
    const currPaise = toPaise(cat.total);
    if (prevPaise > 0 && currPaise > prevPaise) {
      const jumpPaise = currPaise - prevPaise;
      if (!largestJump || jumpPaise > largestJump.jumpPaise) {
        largestJump = { category: cat.category, jumpPaise };
      }
    }
  }
  if (largestJump && largestJump.jumpPaise >= 10000) {
    insights.push({
      id: 'category-increase',
      tone: 'warning',
      text: `Your ${largestJump.category} expenses increased by ${fmt(largestJump.jumpPaise)} compared with last month.`,
    });
  }

  // 5. Online vs Cash spending observation
  if (paymentMethods.onlineExpenses > 0 || paymentMethods.cashExpenses > 0) {
    if (paymentMethods.onlineExpenses > paymentMethods.cashExpenses && paymentMethods.cashExpenses > 0) {
      insights.push({
        id: 'payment-online-higher',
        tone: 'neutral',
        text: `Your online expenses (${fmt(toPaise(paymentMethods.onlineExpenses))}) are higher than your cash expenses (${fmt(toPaise(paymentMethods.cashExpenses))}).`,
      });
    } else if (paymentMethods.cashExpenses > paymentMethods.onlineExpenses && paymentMethods.onlineExpenses > 0) {
      insights.push({
        id: 'payment-cash-higher',
        tone: 'neutral',
        text: `Your cash expenses (${fmt(toPaise(paymentMethods.cashExpenses))}) are higher than your online expenses (${fmt(toPaise(paymentMethods.onlineExpenses))}).`,
      });
    }
  }

  // 6. Cash flow & savings rate
  if (totalIncomePaise > 0 && savingsRate !== null) {
    if (prevSavingsRate !== null && savingsRate > prevSavingsRate) {
      insights.push({
        id: 'savings-improved',
        tone: 'positive',
        text: `Your savings rate improved to ${savingsRate}% (up from ${prevSavingsRate}% last month) with a positive cash flow.`,
      });
    } else if (netCashFlowPaise > 0) {
      insights.push({
        id: 'cashflow-positive',
        tone: 'positive',
        text: `You are maintaining a positive monthly cash flow with a ${savingsRate}% savings rate.`,
      });
    } else if (netCashFlowPaise < 0) {
      insights.push({
        id: 'cashflow-negative',
        tone: 'danger',
        text: `Your monthly expenses exceed your recorded income by ${fmt(netCashFlowPaise)}.`,
      });
    }
  }

  return insights;
};

export const getFinanceOverview = async (user, month, year) => {
  const userId = user._id;
  const currency = user.preferences?.currency || 'INR';
  const currencySymbol =
    currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';

  const { start: monthStart, end: monthEnd } = getMonthBounds(year, month);
  const prev = getPreviousMonthYear(month, year);
  const { start: prevStart, end: prevEnd } = getMonthBounds(prev.year, prev.month);

  // 4-month window for Income vs Expense chart (3 prior months + selected month)
  const chartMonths = [];
  for (let offset = 3; offset >= 0; offset -= 1) {
    let m = month - offset;
    let y = year;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    chartMonths.push({ month: m, year: y, label: SHORT_MONTHS[m - 1] });
  }
  const chartWindowStart = getMonthBounds(chartMonths[0].year, chartMonths[0].month).start;

  const [
    wallet,
    categories,
    monthTxs,
    prevMonthTxs,
    chartWindowTxs,
    budgetDoc,
    recurringList,
    goalsList,
  ] = await Promise.all([
    computeWalletBalances(userId, month, year),
    getUserCategories(userId),
    Transaction.find({ userId, date: { $gte: monthStart, $lte: monthEnd } })
      .sort({ date: -1, createdAt: -1 })
      .lean(),
    Transaction.find({ userId, date: { $gte: prevStart, $lte: prevEnd } })
      .select('type amount amountPaise category paymentMethod date')
      .lean(),
    Transaction.find({ userId, date: { $gte: chartWindowStart, $lte: monthEnd } })
      .select('type amount amountPaise date')
      .lean(),
    MonthlyBudget.findOne({ userId, month, year }).lean(),
    RecurringExpense.find({ userId, isActive: true }).sort({ nextDueDate: 1 }).lean(),
    SavingsGoal.find({ userId }).sort({ createdAt: -1 }).lean(),
  ]);

  // Selected month aggregations in integer paise
  let totalIncomePaise = 0;
  let totalExpensePaise = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  let onlineExpensesPaise = 0;
  let cashExpensesPaise = 0;
  let onlineIncomePaise = 0;
  let cashIncomePaise = 0;

  const categoryTotalsMap = {};
  const categoryCountMap = {};
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailySpendPaise = Array.from({ length: daysInMonth }, () => 0);
  const dailySpendCount = Array.from({ length: daysInMonth }, () => 0);

  for (const tx of monthTxs) {
    const paise = getTxPaise(tx);
    const type = getTxType(tx);
    const method = getTxMethod(tx);

    if (type === 'income') {
      totalIncomePaise += paise;
      incomeCount += 1;
      if (method === 'online') onlineIncomePaise += paise;
      else cashIncomePaise += paise;
    } else {
      totalExpensePaise += paise;
      expenseCount += 1;
      if (method === 'online') onlineExpensesPaise += paise;
      else cashExpensesPaise += paise;

      const cat = tx.category || 'Other';
      categoryTotalsMap[cat] = (categoryTotalsMap[cat] || 0) + paise;
      categoryCountMap[cat] = (categoryCountMap[cat] || 0) + 1;

      const dayIdx = new Date(tx.date).getDate() - 1;
      if (dayIdx >= 0 && dayIdx < daysInMonth) {
        dailySpendPaise[dayIdx] += paise;
        dailySpendCount[dayIdx] += 1;
      }
    }
  }

  // Previous month aggregations
  let prevIncomePaise = 0;
  let prevExpensePaise = 0;
  const prevCategoryMap = {};
  for (const tx of prevMonthTxs) {
    const paise = getTxPaise(tx);
    if (getTxType(tx) === 'income') {
      prevIncomePaise += paise;
    } else {
      prevExpensePaise += paise;
      const cat = tx.category || 'Other';
      prevCategoryMap[cat] = (prevCategoryMap[cat] || 0) + paise;
    }
  }

  const netCashFlowPaise = totalIncomePaise - totalExpensePaise;
  const prevNetCashFlowPaise = prevIncomePaise - prevExpensePaise;
  const savingsRate =
    totalIncomePaise > 0 ? Math.round((netCashFlowPaise / totalIncomePaise) * 100) : null;
  const prevSavingsRate =
    prevIncomePaise > 0 ? Math.round((prevNetCashFlowPaise / prevIncomePaise) * 100) : null;

  // Average daily expense (elapsed days if current month, else full daysInMonth)
  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;
  const divisorDays = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth;
  const avgDailyExpensePaise = Math.round(totalExpensePaise / divisorDays);

  // Category-wise spending array
  const categoryBreakdown = Object.entries(categoryTotalsMap)
    .map(([category, paise]) => ({
      category,
      total: fromPaise(paise),
      percent: totalExpensePaise > 0 ? Math.round((paise / totalExpensePaise) * 100) : 0,
      count: categoryCountMap[category] || 0,
    }))
    .sort((a, b) => b.total - a.total);

  const highestCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;
  const lowestCategory =
    categoryBreakdown.length > 0 ? categoryBreakdown[categoryBreakdown.length - 1] : null;

  // Monthly budget & category limits (strictly excludes income!)
  const budgetAmountPaise =
    budgetDoc && budgetDoc.amount !== undefined && budgetDoc.amount !== null
      ? toPaise(budgetDoc.amount)
      : null;
  const remainingBudgetPaise =
    budgetAmountPaise !== null ? budgetAmountPaise - totalExpensePaise : null;
  const budgetUsagePercent =
    budgetAmountPaise !== null && budgetAmountPaise > 0
      ? Math.round((totalExpensePaise / budgetAmountPaise) * 100)
      : null;

  const categoryLimits = (budgetDoc?.categoryLimits || []).map((cl) => {
    const limitPaise =
      typeof cl.limitPaise === 'number' ? cl.limitPaise : toPaise(cl.limit || 0);
    const spentPaise = categoryTotalsMap[cl.category] || 0;
    const usagePercent = limitPaise > 0 ? Math.round((spentPaise / limitPaise) * 100) : 0;
    return {
      category: cl.category,
      limit: fromPaise(limitPaise),
      spent: fromPaise(spentPaise),
      remaining: fromPaise(limitPaise - spentPaise),
      usagePercent,
      warningLevel: getBudgetWarningLevel(usagePercent),
    };
  });

  // 4-month Income vs Expense chart
  const incomeVsExpense = chartMonths.map((cm) => {
    const bounds = getMonthBounds(cm.year, cm.month);
    let inc = 0;
    let exp = 0;
    for (const tx of chartWindowTxs) {
      if (tx.date >= bounds.start && tx.date <= bounds.end) {
        const paise = getTxPaise(tx);
        if (getTxType(tx) === 'income') inc += paise;
        else exp += paise;
      }
    }
    return {
      month: cm.month,
      year: cm.year,
      label: cm.label,
      income: fromPaise(inc),
      expense: fromPaise(exp),
    };
  });

  // Daily spending trend
  let peakDay = null;
  const dailyTrend = dailySpendPaise.map((paise, idx) => {
    const entry = {
      day: idx + 1,
      label: `Day ${idx + 1}`,
      amount: fromPaise(paise),
      count: dailySpendCount[idx],
    };
    if (paise > 0 && (!peakDay || paise > toPaise(peakDay.amount))) {
      peakDay = entry;
    }
    return entry;
  });

  const paymentMethods = {
    onlineExpenses: fromPaise(onlineExpensesPaise),
    cashExpenses: fromPaise(cashExpensesPaise),
    onlineIncome: fromPaise(onlineIncomePaise),
    cashIncome: fromPaise(cashIncomePaise),
  };

  // Month-over-month comparison
  const allComparedCategories = Array.from(
    new Set([...Object.keys(categoryTotalsMap), ...Object.keys(prevCategoryMap)])
  );
  const categoryComparison = allComparedCategories
    .map((category) => {
      const currPaise = categoryTotalsMap[category] || 0;
      const prevPaise = prevCategoryMap[category] || 0;
      return {
        category,
        current: fromPaise(currPaise),
        previous: fromPaise(prevPaise),
        delta: fromPaise(currPaise - prevPaise),
      };
    })
    .sort((a, b) => b.current - a.current);

  const calcChangePercent = (curr, prevVal) => {
    if (prevVal <= 0) return null;
    return Math.round(((curr - prevVal) / prevVal) * 100);
  };

  const insights = generateFinancialInsights({
    totalIncomePaise,
    totalExpensePaise,
    prevIncomePaise,
    prevExpensePaise,
    netCashFlowPaise,
    savingsRate,
    prevSavingsRate,
    categoryBreakdown,
    prevCategoryMap,
    budgetUsagePercent,
    budgetAmountPaise,
    paymentMethods,
    currencySymbol,
  });

  // Format recent 6 transactions cleanly
  const recentTransactions = monthTxs.slice(0, 6).map((tx) => ({
    ...tx,
    type: getTxType(tx),
    paymentMethod: getTxMethod(tx),
    amount: fromPaise(getTxPaise(tx)),
  }));

  // Enrich goals with progress
  const goals = goalsList.map((g) => {
    const targetP = typeof g.targetPaise === 'number' ? g.targetPaise : toPaise(g.targetAmount);
    const currentP = typeof g.currentPaise === 'number' ? g.currentPaise : toPaise(g.currentAmount);
    const remainingP = Math.max(0, targetP - currentP);
    const progressPercent = targetP > 0 ? Math.min(100, Math.round((currentP / targetP) * 100)) : 0;
    return {
      ...g,
      targetAmount: fromPaise(targetP),
      currentAmount: fromPaise(currentP),
      remainingAmount: fromPaise(remainingP),
      progressPercent,
    };
  });

  // Enrich recurring bills with days-until-due reminder status
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const recurring = recurringList.map((r) => {
    const due = new Date(r.nextDueDate);
    const dueMidnight = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const daysUntilDue = Math.round((dueMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
    return {
      ...r,
      amount: fromPaise(typeof r.amountPaise === 'number' ? r.amountPaise : toPaise(r.amount)),
      daysUntilDue,
      isDueSoon: daysUntilDue <= 7,
    };
  });

  return {
    month,
    year,
    currency,
    wallet,
    categories,
    summary: {
      totalIncome: fromPaise(totalIncomePaise),
      totalExpenses: fromPaise(totalExpensePaise),
      netCashFlow: fromPaise(netCashFlowPaise),
      transactionCount: monthTxs.length,
      incomeCount,
      expenseCount,
      avgDailyExpense: fromPaise(avgDailyExpensePaise),
      savingsRate,
      incomeChangePercent: calcChangePercent(totalIncomePaise, prevIncomePaise),
      expenseChangePercent: calcChangePercent(totalExpensePaise, prevExpensePaise),
    },
    budget: {
      _id: budgetDoc?._id || null,
      budgetAmount: budgetAmountPaise !== null ? fromPaise(budgetAmountPaise) : null,
      totalExpenses: fromPaise(totalExpensePaise),
      remainingBudget: remainingBudgetPaise !== null ? fromPaise(remainingBudgetPaise) : null,
      usagePercent: budgetUsagePercent,
      warningLevel: getBudgetWarningLevel(budgetUsagePercent),
      isOverBudget: remainingBudgetPaise !== null && remainingBudgetPaise < 0,
      categoryLimits,
    },
    analytics: {
      categoryBreakdown,
      highestCategory,
      lowestCategory,
      incomeVsExpense,
      dailyTrend,
      peakDay,
      paymentMethods,
      comparison: {
        previousMonth: prev.month,
        previousYear: prev.year,
        previousLabel: `${SHORT_MONTHS[prev.month - 1]} ${prev.year}`,
        currentIncome: fromPaise(totalIncomePaise),
        previousIncome: fromPaise(prevIncomePaise),
        currentExpenses: fromPaise(totalExpensePaise),
        previousExpenses: fromPaise(prevExpensePaise),
        currentSavingsRate: savingsRate,
        previousSavingsRate: prevSavingsRate,
        categories: categoryComparison,
      },
    },
    insights,
    recentTransactions,
    recurring,
    goals,
  };
};
