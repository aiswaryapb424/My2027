import { Habit } from '../models/Habit.js';
import { HabitCompletion } from '../models/HabitCompletion.js';
import { calculateStreak, formatDateKey, getLastNDays } from '../utils/dateUtils.js';

/**
 * Enrich a list of habits with completion stats: today's status, 7-day history,
 * 30-day history, current streak, and 30-day completion rate.
 */
export const enrichHabitsWithStats = async (userId, habits, todayKey = formatDateKey()) => {
  if (!habits.length) return [];

  const habitIds = habits.map((h) => h._id);
  const last7Days = getLastNDays(7, todayKey);
  const last30Days = getLastNDays(30, todayKey);

  // Fetch all completions for these habits (needed for accurate streak calculation)
  const completions = await HabitCompletion.find({
    userId,
    habitId: { $in: habitIds },
  }).lean();

  const completionsByHabit = new Map();
  for (const c of completions) {
    const key = c.habitId.toString();
    if (!completionsByHabit.has(key)) {
      completionsByHabit.set(key, new Set());
    }
    completionsByHabit.get(key).add(c.date);
  }

  return habits.map((habitDoc) => {
    const habit = habitDoc.toObject ? habitDoc.toObject() : habitDoc;
    const datesSet = completionsByHabit.get(habit._id.toString()) || new Set();

    const completedToday = datesSet.has(todayKey);
    const currentStreak = calculateStreak(datesSet, todayKey);

    const weeklyHistory = last7Days.map((date) => ({
      date,
      completed: datesSet.has(date),
    }));

    const monthlyHistory = last30Days.map((date) => ({
      date,
      completed: datesSet.has(date),
    }));

    const weeklyCompletedCount = weeklyHistory.filter((d) => d.completed).length;
    const monthlyCompletedCount = monthlyHistory.filter((d) => d.completed).length;

    // Denominator for 30-day completion percentage: days since habit creation (capped at 30, min 1)
    const createdKey = formatDateKey(habit.createdAt || new Date());
    const activeDaysInWindow = last30Days.filter((d) => d >= createdKey).length || 1;
    const targetDaysPerWeek = habit.targetFrequency?.type === 'weekly'
      ? (habit.targetFrequency?.daysPerWeek || habit.targetFrequency?.daysOfWeek?.length || 7)
      : 7;
    const expectedInWindow = Math.max(1, Math.round((activeDaysInWindow / 7) * targetDaysPerWeek));
    const completionRate = Math.min(100, Math.round((monthlyCompletedCount / expectedInWindow) * 100));

    return {
      ...habit,
      completedToday,
      currentStreak,
      totalCompletions: datesSet.size,
      weeklyCompletedCount,
      monthlyCompletedCount,
      completionRate,
      weeklyHistory,
      monthlyHistory,
    };
  });
};

/**
 * Compute overall habit streak for a user: consecutive days where the user
 * completed at least one active habit.
 */
export const getOverallHabitSummary = async (userId, todayKey = formatDateKey()) => {
  const activeHabits = await Habit.find({ userId, isArchived: false }).lean();
  if (!activeHabits.length) {
    return {
      totalActiveHabits: 0,
      completedTodayCount: 0,
      todayProgressPercent: null,
      overallStreak: 0,
      longestHabitStreak: 0,
    };
  }

  const enriched = await enrichHabitsWithStats(userId, activeHabits, todayKey);
  const completedTodayCount = enriched.filter((h) => h.completedToday).length;
  const todayProgressPercent = Math.round((completedTodayCount / activeHabits.length) * 100);
  const longestHabitStreak = Math.max(0, ...enriched.map((h) => h.currentStreak));

  // Overall streak across any active habit completion
  const allCompletions = await HabitCompletion.find({
    userId,
    habitId: { $in: activeHabits.map((h) => h._id) },
  })
    .select('date')
    .lean();

  const allCompletedDates = new Set(allCompletions.map((c) => c.date));
  const overallStreak = calculateStreak(allCompletedDates, todayKey);

  return {
    totalActiveHabits: activeHabits.length,
    completedTodayCount,
    todayProgressPercent,
    overallStreak,
    longestHabitStreak,
  };
};
