import { Habit } from '../models/Habit.js';
import { HabitCompletion } from '../models/HabitCompletion.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { enrichHabitsWithStats, getOverallHabitSummary } from '../services/habitService.js';
import { formatDateKey } from '../utils/dateUtils.js';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const listHabits = asyncHandler(async (req, res) => {
  const { includeArchived = 'true' } = req.query;
  const query = { userId: req.user._id };
  if (includeArchived === 'false') {
    query.isArchived = false;
  }

  const habits = await Habit.find(query).sort({ isArchived: 1, createdAt: -1 });
  const enriched = await enrichHabitsWithStats(req.user._id, habits);
  const summary = await getOverallHabitSummary(req.user._id);

  res.status(200).json({
    success: true,
    data: {
      habits: enriched,
      summary,
    },
  });
});

export const createHabit = asyncHandler(async (req, res) => {
  const { name, description, category, targetFrequency, reminderTime } = req.body;

  if (!name || !name.trim()) {
    throw new ApiError(400, 'Habit name is required.');
  }

  const freqType = targetFrequency?.type === 'weekly' ? 'weekly' : 'daily';
  const daysOfWeek =
    freqType === 'weekly' && Array.isArray(targetFrequency?.daysOfWeek) && targetFrequency.daysOfWeek.length > 0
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

  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit]);

  res.status(201).json({
    success: true,
    message: 'Habit created.',
    data: { habit: enriched },
  });
});

export const getHabitById = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
  if (!habit) {
    throw new ApiError(404, 'Habit not found.');
  }
  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit]);
  res.status(200).json({
    success: true,
    data: { habit: enriched },
  });
});

export const updateHabit = asyncHandler(async (req, res) => {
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
      freqType === 'weekly' && Array.isArray(targetFrequency?.daysOfWeek) && targetFrequency.daysOfWeek.length > 0
        ? [...new Set(targetFrequency.daysOfWeek.map(Number).filter((d) => d >= 0 && d <= 6))].sort()
        : [0, 1, 2, 3, 4, 5, 6];
    const daysPerWeek =
      freqType === 'weekly'
        ? Math.min(7, Math.max(1, Number(targetFrequency?.daysPerWeek || daysOfWeek.length || 3)))
        : 7;
    habit.targetFrequency = { type: freqType, daysOfWeek, daysPerWeek };
  }

  await habit.save();
  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit]);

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

  const existing = await HabitCompletion.findOne({
    userId: req.user._id,
    habitId: habit._id,
    date: dateKey,
  });

  let completed;
  if (existing) {
    await HabitCompletion.deleteOne({ _id: existing._id });
    completed = false;
  } else {
    await HabitCompletion.create({
      userId: req.user._id,
      habitId: habit._id,
      date: dateKey,
      completedAt: new Date(),
    });
    completed = true;
  }

  const [enriched] = await enrichHabitsWithStats(req.user._id, [habit]);
  const summary = await getOverallHabitSummary(req.user._id);

  res.status(200).json({
    success: true,
    message: completed ? 'Habit marked complete.' : 'Habit completion undone.',
    data: {
      completed,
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
