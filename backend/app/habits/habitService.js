import { Habit } from './Habit.js';
import { HabitCompletion } from './HabitCompletion.js';
import { calculateStreak, formatDateKey, getLastNDays, parseDateKey } from '../shared/dateUtils.js';

const WEEK_DAY_LABELS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/**
 * Get the 7 YYYY-MM-DD keys for the Monday–Sunday week containing todayKey.
 */
const getCurrentMonToSunWeek = (todayKey = formatDateKey()) => {
  const today = parseDateKey(todayKey);
  const jsDay = today.getDay(); // 0=Sun..6=Sat
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMon);

  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push({
      date: formatDateKey(d),
      label: WEEK_DAY_LABELS[i],
    });
  }
  return days;
};

/**
 * Enrich a list of habits with completion stats: today's status, 7-day history,
 * 30-day history, current streak, 30-day completion rate, selected-month grid logs,
 * and current Mon-Sun week logs for weekly rituals.
 */
export const enrichHabitsWithStats = async (userId, habits, options = {}) => {
  if (!habits.length) return [];

  const todayKey = options.todayKey || formatDateKey();
  const todayDate = parseDateKey(todayKey);
  const targetYear = Number.isInteger(options.year) ? options.year : todayDate.getFullYear();
  const targetMonth = Number.isInteger(options.month) ? options.month : todayDate.getMonth() + 1;
  const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
  const monthPrefix = `${targetYear}-${String(targetMonth).padStart(2, '0')}-`;

  const habitIds = habits.map((h) => h._id);
  const last7Days = getLastNDays(7, todayKey);
  const last30Days = getLastNDays(30, todayKey);
  const currentWeekDays = getCurrentMonToSunWeek(todayKey);

  // Fetch all completions for these habits (needed for accurate streak & month grid)
  const completions = await HabitCompletion.find({
    userId,
    habitId: { $in: habitIds },
  }).lean();

  // Map habitId -> Map(dateKey -> 'done' | 'partial')
  const completionsByHabit = new Map();
  for (const c of completions) {
    const key = c.habitId.toString();
    if (!completionsByHabit.has(key)) {
      completionsByHabit.set(key, new Map());
    }
    completionsByHabit.get(key).set(c.date, c.status === 'partial' ? 'partial' : 'done');
  }

  return habits.map((habitDoc) => {
    const habit = habitDoc.toObject ? habitDoc.toObject() : habitDoc;
    const statusMap = completionsByHabit.get(habit._id.toString()) || new Map();

    // Full-completion dates (status === 'done') used for streaks and standard completion counts
    const doneDatesSet = new Set();
    for (const [dateStr, st] of statusMap.entries()) {
      if (st === 'done') doneDatesSet.add(dateStr);
    }

    const completedToday = doneDatesSet.has(todayKey);
    const todayStatus = statusMap.get(todayKey) || 'none';
    const currentStreak = calculateStreak(doneDatesSet, todayKey);

    const weeklyHistory = last7Days.map((date) => ({
      date,
      completed: doneDatesSet.has(date),
      status: statusMap.get(date) || 'none',
    }));

    const monthlyHistory = last30Days.map((date) => ({
      date,
      completed: doneDatesSet.has(date),
      status: statusMap.get(date) || 'none',
    }));

    // Selected calendar month grid (day 1..daysInMonth -> 'done' | 'partial' | 'none')
    const monthLogs = {};
    let monthScore = 0;
    let monthDoneDays = 0;
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${monthPrefix}${String(d).padStart(2, '0')}`;
      const st = statusMap.get(dateStr);
      if (st === 'done') {
        monthLogs[d] = 'done';
        monthScore += 1;
        monthDoneDays += 1;
      } else if (st === 'partial') {
        monthLogs[d] = 'partial';
        monthScore += 0.5;
      }
    }
    const monthCompletionRate = Math.round((monthScore / daysInMonth) * 100);

    // Current week Mon–Sun logs for Weekly Rituals
    const currentWeekLogs = currentWeekDays.map(({ date, label }) => ({
      date,
      label,
      completed: doneDatesSet.has(date),
      status: statusMap.get(date) || 'none',
    }));

    const weeklyCompletedCount = weeklyHistory.filter((d) => d.completed).length;
    const monthlyCompletedCount = monthlyHistory.filter((d) => d.completed).length;

    const createdKey = formatDateKey(habit.createdAt || new Date());
    const activeDaysInWindow = last30Days.filter((d) => d >= createdKey).length || 1;
    const targetDaysPerWeek =
      habit.targetFrequency?.type === 'weekly'
        ? habit.targetFrequency?.daysPerWeek || habit.targetFrequency?.daysOfWeek?.length || 7
        : 7;
    const expectedInWindow = Math.max(1, Math.round((activeDaysInWindow / 7) * targetDaysPerWeek));
    const completionRate = Math.min(100, Math.round((monthlyCompletedCount / expectedInWindow) * 100));

    return {
      ...habit,
      completedToday,
      todayStatus,
      currentStreak,
      totalCompletions: doneDatesSet.size,
      weeklyCompletedCount,
      monthlyCompletedCount,
      completionRate,
      weeklyHistory,
      monthlyHistory,
      monthLogs,
      monthDoneDays,
      monthCompletionRate,
      currentWeekLogs,
    };
  });
};

/**
 * Compute overall habit summary for Dashboard & Habit Tracker.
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
      bestStreakHabitName: null,
    };
  }

  const enriched = await enrichHabitsWithStats(userId, activeHabits, { todayKey });
  const completedTodayCount = enriched.filter((h) => h.completedToday).length;
  const todayProgressPercent = Math.round((completedTodayCount / activeHabits.length) * 100);

  let longestHabitStreak = 0;
  let bestStreakHabitName = null;
  for (const h of enriched) {
    if (h.currentStreak > longestHabitStreak || (bestStreakHabitName === null && h.currentStreak === 0)) {
      longestHabitStreak = h.currentStreak;
      bestStreakHabitName = h.name;
    }
  }

  // Overall streak across any active habit full completion
  const allCompletions = await HabitCompletion.find({
    userId,
    habitId: { $in: activeHabits.map((h) => h._id) },
    status: { $ne: 'partial' },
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
    bestStreakHabitName,
  };
};
