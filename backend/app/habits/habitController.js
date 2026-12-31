import { Habit } from './Habit.js';
import { HabitCompletion } from './HabitCompletion.js';
import { ApiError, asyncHandler } from '../shared/apiError.js';
import { enrichHabitsWithStats, getOverallHabitSummary } from './habitService.js';
import { formatDateKey } from '../shared/dateUtils.js';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const parseMonthOptions = (source = {}) => {
  const now = new Date();
  const year = source.year ? Number(source.year) : now.getFullYear();
  const month = source.month ? Number(source.month) : now.getMonth() + 1;
  return {
    year: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : now.getFullYear(),
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : now.getMonth() + 1,
  };
};

export const listHabits = asyncHandler(async (req, res) => {
  const { includeArchived = 'true' } = req.query;
  const { year, month } = parseMonthOptions(req.query);
  const query = { userId: req.user._id };
  if (includeArchived === 'false') {
    query.isArchived = false;
  }

  const habits = await Habit.find(query).sort({ isArchived: 1, createdAt: -1 });
  const enriched = await enrichHabitsWithStats(req.user._id, habits, { year, month });
  const summary = await getOverallHabitSummary(req.user._id);

  res.status(200).json({
    success: true,
    data: {
      year,
      month,
      daysInMonth: new Date(year, month, 0).getDate(),
      habits: enriched,
      summary,
    },
  });
});

export const createHabit = asyncHandler(async (req, res) => {
  const { name, description, category, targetFrequency, reminderTime } = req.body;
  const { year, month } = parseMonthOptions(req.body);

  if (!name || !name.trim()) {
    throw new ApiError(400, 'Habit name is required.');
  }

  const freqType = targetFrequency?.type === 'weekly' ? 'weekly' : 'daily';
  const daysOfWeek =
    freqType === 'weekly' &&
    Array.isArray(targetFrequency?.daysOfWeek) &&
    targetFrequency.daysOfWeek.length > 0
      ? [...new Set(targetFrequency.daysOfWeek.map(Number).filter((d) => d >= 0 && d <= 6))].sort()
      : [0, 1, 2, 3, 4, 5, 6];
  const daysPerWeek =
    freqType === 'weekly'
      ? Math.min(7, Math.max(1, Number(targetFrequency?.daysPerWeek || daysOfWeek.length || 3)))
      : 7;

  const habit = await Habit.create({
    userId: req.user._id,
    name: name.trim(),
    description: description ? String(description).trim() : '',
    category: category ? String(category).trim() : 'Personal Growth',
    targetFrequency: {
      type: freqType,
      daysOfWeek,
      daysPerWeek,
    },
    reminderTime: reminderTime ? String(reminderTime).trim() : '',
  });

  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit], { year, month });

  res.status(201).json({
    success: true,
    message: 'Habit created.',
    data: { habit: enriched },
  });
});

export const getHabitById = asyncHandler(async (req, res) => {
  const { year, month } = parseMonthOptions(req.query);
  const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
  if (!habit) {
    throw new ApiError(404, 'Habit not found.');
  }
  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit], { year, month });
  res.status(200).json({
    success: true,
    data: { habit: enriched },
  });
});

export const updateHabit = asyncHandler(async (req, res) => {
  const { year, month } = parseMonthOptions(req.body);
  const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
  if (!habit) {
    throw new ApiError(404, 'Habit not found.');
  }

  const { name, description, category, targetFrequency, reminderTime, isArchived } = req.body;

  if (name !== undefined) {
    if (!String(name).trim()) {
      throw new ApiError(400, 'Habit name cannot be empty.');
    }
    habit.name = String(name).trim();
  }
  if (description !== undefined) habit.description = String(description).trim();
  if (category !== undefined) habit.category = String(category).trim() || 'Personal Growth';
  if (reminderTime !== undefined) habit.reminderTime = String(reminderTime).trim();
  if (isArchived !== undefined) habit.isArchived = Boolean(isArchived);

  if (targetFrequency !== undefined) {
    const freqType = targetFrequency?.type === 'weekly' ? 'weekly' : 'daily';
    const daysOfWeek =
      freqType === 'weekly' &&
      Array.isArray(targetFrequency?.daysOfWeek) &&
      targetFrequency.daysOfWeek.length > 0
        ? [...new Set(targetFrequency.daysOfWeek.map(Number).filter((d) => d >= 0 && d <= 6))].sort()
        : [0, 1, 2, 3, 4, 5, 6];
    const daysPerWeek =
      freqType === 'weekly'
        ? Math.min(7, Math.max(1, Number(targetFrequency?.daysPerWeek || daysOfWeek.length || 3)))
        : 7;
    habit.targetFrequency = { type: freqType, daysOfWeek, daysPerWeek };
  }

  await habit.save();
  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit], { year, month });

  res.status(200).json({
    success: true,
    message: 'Habit updated.',
    data: { habit: enriched },
  });
});

export const deleteHabit = asyncHandler(async (req, res) => {
  const habit = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!habit) {
    throw new ApiError(404, 'Habit not found.');
  }

  await HabitCompletion.deleteMany({ habitId: habit._id, userId: req.user._id });

  res.status(200).json({
    success: true,
    message: 'Habit and its completion history deleted.',
  });
});

export const toggleHabitCompletion = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
  if (!habit) {
    throw new ApiError(404, 'Habit not found.');
  }

  const dateKey = req.body.date || formatDateKey();
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }

  const { status: requestedStatus, cycle = false } = req.body;
  const { year, month } = parseMonthOptions(req.body);

  const existing = await HabitCompletion.findOne({
    userId: req.user._id,
    habitId: habit._id,
    date: dateKey,
  });

  let nextStatus;
  if (requestedStatus && ['done', 'partial', 'none'].includes(requestedStatus)) {
    nextStatus = requestedStatus;
  } else if (cycle) {
    // Cycle: none -> done -> partial -> none (matches Stitch Monthly Habit Grid)
    const currentStatus = existing ? (existing.status === 'partial' ? 'partial' : 'done') : 'none';
    nextStatus = currentStatus === 'none' ? 'done' : currentStatus === 'done' ? 'partial' : 'none';
  } else {
    // Standard toggle: none <-> done
    nextStatus = existing ? 'none' : 'done';
  }

  if (nextStatus === 'none') {
    if (existing) {
      await HabitCompletion.deleteOne({ _id: existing._id });
    }
  } else if (existing) {
    existing.status = nextStatus;
    existing.completedAt = new Date();
    await existing.save();
  } else {
    await HabitCompletion.create({
      userId: req.user._id,
      habitId: habit._id,
      date: dateKey,
      status: nextStatus,
      completedAt: new Date(),
    });
  }

  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit], { year, month });
  const summary = await getOverallHabitSummary(req.user._id);

  res.status(200).json({
    success: true,
    message:
      nextStatus === 'done'
        ? 'Habit marked complete.'
        : nextStatus === 'partial'
          ? 'Habit marked partial.'
          : 'Habit completion cleared.',
    data: {
      completed: nextStatus === 'done',
      status: nextStatus,
      date: dateKey,
      habit: enriched,
      summary,
    },
  });
});

export const getHabitCompletions = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
  if (!habit) {
    throw new ApiError(404, 'Habit not found.');
  }

  const completions = await HabitCompletion.find({
    userId: req.user._id,
    habitId: habit._id,
  }).sort({ date: -1 });

  res.status(200).json({
    success: true,
    data: { completions },
  });
});
