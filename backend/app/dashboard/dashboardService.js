import { Task } from '../tasks/Task.js';
import { VisionBoard } from '../visionBoard/VisionBoard.js';
import { WaterIntake } from '../waterIntake/WaterIntake.js';
import { MonthlyBudget } from '../budgets/MonthlyBudget.js';
import { Expense } from '../expenses/Expense.js';
import { Note } from '../notes/Note.js';
import { Habit } from '../habits/Habit.js';
import { getOverallHabitSummary } from '../habits/habitService.js';
import { formatDateKey, getDayBounds, getMonthBounds } from '../shared/dateUtils.js';

export const getDashboardSummary = async (user) => {
  const userId = user._id;
  const now = new Date();
  const todayKey = formatDateKey(now);
  const { start: todayStart, end: todayEnd } = getDayBounds(now);
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const { start: monthStart, end: monthEnd } = getMonthBounds(currentYear, currentMonth);

  const [
    todayTasks,
    upcomingTasks,
    allTasksCount,
    habitSummary,
    visionBoard,
    waterRecord,
    monthlyBudget,
    monthlyExpenses,
    notesCount,
  ] = await Promise.all([
    Task.find({
      userId,
      dueDate: { $gte: todayStart, $lte: todayEnd },
    }).sort({ isCompleted: 1, priority: 1, createdAt: -1 }),
    Task.find({
      userId,
      isCompleted: false,
      dueDate: { $gt: todayEnd },
    })
      .sort({ dueDate: 1 })
      .limit(6),
    Task.countDocuments({ userId }),
    getOverallHabitSummary(userId, todayKey),
    VisionBoard.findOne({ userId }).lean(),
    WaterIntake.findOne({ userId, date: todayKey }).lean(),
    MonthlyBudget.findOne({ userId, month: currentMonth, year: currentYear }).lean(),
    Expense.find({
      userId,
      type: { $ne: 'income' },
      date: { $gte: monthStart, $lte: monthEnd },
    }).lean(),
    Note.countDocuments({ userId }),
  ]);

  // Today's task stats
  const todayCompletedTasks = todayTasks.filter((t) => t.isCompleted).length;
  const todayTotalTasks = todayTasks.length;
  const todayTasksPercent =
    todayTotalTasks > 0 ? Math.round((todayCompletedTasks / todayTotalTasks) * 100) : null;

  // Monthly finance stats
  const totalMonthlySpend = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);
  const budgetAmount = monthlyBudget ? monthlyBudget.amount : null;
  const remainingBudget = budgetAmount !== null ? budgetAmount - totalMonthlySpend : null;
  const budgetUsagePercent =
    budgetAmount && budgetAmount > 0
      ? Math.round((totalMonthlySpend / budgetAmount) * 100)
      : null;

  // Water stats
  const dailyWaterGoal = waterRecord?.dailyGoal || user.preferences?.dailyWaterGoal || 8;
  const waterGlasses = waterRecord?.glasses || 0;
  const waterPercent =
    dailyWaterGoal > 0 ? Math.min(100, Math.round((waterGlasses / dailyWaterGoal) * 100)) : null;

  // Life at a Glance — strictly calculated from real data, null if not yet tracked
  const healthMetrics = [];
  if (waterRecord) {
    healthMetrics.push(waterPercent);
  }
  const financeScore =
    budgetAmount !== null && budgetAmount > 0
      ? Math.max(0, Math.min(100, Math.round(((budgetAmount - totalMonthlySpend) / budgetAmount) * 100)))
      : null;

  const lifeAtAGlance = [
    {
      key: 'productivity',
      label: 'Productivity',
      progress: todayTasksPercent,
      detail:
        todayTotalTasks > 0
          ? `${todayCompletedTasks} of ${todayTotalTasks} tasks completed today`
          : allTasksCount > 0
            ? 'No tasks scheduled for today'
            : 'No tasks tracked yet',
    },
    {
      key: 'health',
      label: 'Health & Hydration',
      progress: healthMetrics.length > 0 ? healthMetrics[0] : null,
      detail: waterRecord
        ? `${waterGlasses} of ${dailyWaterGoal} glasses of water today`
        : 'Log water intake to track hydration',
    },
    {
      key: 'finance',
      label: 'Finance',
      progress: budgetUsagePercent !== null ? Math.min(100, budgetUsagePercent) : null,
      isBudgetUsage: true,
      isOverBudget: remainingBudget !== null && remainingBudget < 0,
      detail:
        budgetAmount !== null
          ? `${budgetUsagePercent}% of monthly budget used`
          : monthlyExpenses.length > 0
            ? `${monthlyExpenses.length} expense${monthlyExpenses.length === 1 ? '' : 's'} logged this month`
            : 'Set a monthly budget to track',
    },
    {
      key: 'growth',
      label: 'Personal Growth',
      progress: habitSummary.todayProgressPercent,
      detail:
        habitSummary.totalActiveHabits > 0
          ? `${habitSummary.completedTodayCount} of ${habitSummary.totalActiveHabits} habits done today`
          : 'Create habits to track growth',
    },
  ];

  return {
    date: todayKey,
    currency: user.preferences?.currency || 'INR',
    summaryCards: {
      tasksCompleted: {
        completed: todayCompletedTasks,
        total: todayTotalTasks,
        percent: todayTasksPercent,
      },
      habitProgress: {
        completedToday: habitSummary.completedTodayCount,
        totalActive: habitSummary.totalActiveHabits,
        percent: habitSummary.todayProgressPercent,
      },
      monthlySpend: {
        spent: totalMonthlySpend,
        budget: budgetAmount,
        remaining: remainingBudget,
        usagePercent: budgetUsagePercent,
        month: currentMonth,
        year: currentYear,
        expenseCount: monthlyExpenses.length,
      },
      currentStreak: {
        days: habitSummary.overallStreak,
        longestHabitStreak: habitSummary.longestHabitStreak,
        hasHabits: habitSummary.totalActiveHabits > 0,
      },
    },
    todaysPlan: todayTasks,
    upcomingTasks,
    visionBoard: visionBoard
      ? {
          id: visionBoard._id,
          imageUrl: visionBoard.imageUrl,
          originalFileName: visionBoard.originalFileName,
          uploadedAt: visionBoard.uploadedAt,
        }
      : null,
    waterIntake: {
      glasses: waterGlasses,
      dailyGoal: dailyWaterGoal,
      percent: waterPercent,
      tracked: Boolean(waterRecord),
    },
    lifeAtAGlance,
    counts: {
      totalTasks: allTasksCount,
      notesCount,
    },
    notifications: [], // No fake notifications
  };
};

export const searchUserContent = async (userId, query) => {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return { tasks: [], notes: [], habits: [] };
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');

  const [tasks, notes, habits] = await Promise.all([
    Task.find({
      userId,
      $or: [{ title: regex }, { description: regex }, { category: regex }],
    })
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    Note.find({
      userId,
      $or: [{ title: regex }, { content: regex }],
    })
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    Habit.find({
      userId,
      isArchived: false,
      $or: [{ name: regex }, { description: regex }, { category: regex }],
    })
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
  ]);

  return { tasks, notes, habits };
};
