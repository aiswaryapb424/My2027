import { Task } from './Task.js';
import { ApiError, asyncHandler } from '../shared/apiError.js';
import { getDayBounds } from '../shared/dateUtils.js';

const parseDueDate = (value) => {
  if (!value) return null;
  // If YYYY-MM-DD, parse in local noon to avoid timezone date-shifting
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, 'Invalid due date.');
  }
  return parsed;
};

export const listTasks = asyncHandler(async (req, res) => {
  const { filter = 'all', date } = req.query;
  const query = { userId: req.user._id };
  const { start: todayStart, end: todayEnd } = getDayBounds(new Date());

  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [y, m, d] = date.split('-').map(Number);
    const { start, end } = getDayBounds(new Date(y, m - 1, d));
    query.dueDate = { $gte: start, $lte: end };
  } else if (filter === 'today') {
    query.dueDate = { $gte: todayStart, $lte: todayEnd };
  } else if (filter === 'upcoming') {
    query.dueDate = { $gt: todayEnd };
    query.isCompleted = false;
  } else if (filter === 'completed') {
    query.isCompleted = true;
  }

  const tasks = await Task.find(query).sort({
    isCompleted: 1,
    dueDate: 1,
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    data: { tasks },
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const { title, description, dueDate, dueTime, priority, category } = req.body;

  if (!title || !title.trim()) {
    throw new ApiError(400, 'Task title is required.');
  }

  const task = await Task.create({
    userId: req.user._id,
    title: title.trim(),
    description: description ? String(description).trim() : '',
    dueDate: parseDueDate(dueDate),
    dueTime: dueTime ? String(dueTime).trim() : '',
    priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
    category: category ? String(category).trim() : '',
  });

  res.status(201).json({
    success: true,
    message: 'Task created.',
    data: { task },
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }
  res.status(200).json({
    success: true,
    data: { task },
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const { title, description, dueDate, dueTime, priority, category, isCompleted } = req.body;

  if (title !== undefined) {
    if (!String(title).trim()) {
      throw new ApiError(400, 'Task title cannot be empty.');
    }
    task.title = String(title).trim();
  }
  if (description !== undefined) task.description = String(description).trim();
  if (dueDate !== undefined) task.dueDate = parseDueDate(dueDate);
  if (dueTime !== undefined) task.dueTime = String(dueTime).trim();
  if (priority !== undefined && ['High', 'Medium', 'Low'].includes(priority)) {
    task.priority = priority;
  }
  if (category !== undefined) task.category = String(category).trim();
  if (isCompleted !== undefined) {
    const nextState = Boolean(isCompleted);
    task.isCompleted = nextState;
    task.completedAt = nextState ? new Date() : null;
  }

  await task.save();

  res.status(200).json({
    success: true,
    message: 'Task updated.',
    data: { task },
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted.',
  });
});
