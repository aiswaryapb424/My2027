import { DailyJournal, VALID_MOODS } from './DailyJournal.js';
import { Task } from '../tasks/Task.js';
import { WaterIntake } from '../waterIntake/WaterIntake.js';
import { ApiError, asyncHandler } from '../shared/apiError.js';
import { formatDateKey, getMonthBounds } from '../shared/dateUtils.js';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const getJournalByDate = asyncHandler(async (req, res) => {
  const dateKey = req.query.date || formatDateKey();
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }

  const entry = await DailyJournal.findOne({ userId: req.user._id, date: dateKey }).lean();

  res.status(200).json({
    success: true,
    data: {
      entry: entry || {
        date: dateKey,
        mood: null,
        journal: '',
        intention: '',
        journalSavedAt: null,
      },
    },
  });
});

export const upsertJournalEntry = asyncHandler(async (req, res) => {
  const dateKey = req.body.date || formatDateKey();
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }

  const { mood, journal, intention } = req.body;

  let entry = await DailyJournal.findOne({ userId: req.user._id, date: dateKey });
  if (!entry) {
    entry = new DailyJournal({
      userId: req.user._id,
      date: dateKey,
    });
  }

  if (mood !== undefined) {
    if (mood !== null && mood !== '' && !VALID_MOODS.includes(mood)) {
      throw new ApiError(400, 'Invalid mood value.');
    }
    entry.mood = mood || null;
  }

  if (journal !== undefined) {
    const trimmed = String(journal).trim();
    entry.journal = String(journal);
    entry.journalSavedAt = trimmed ? new Date() : null;
  }

  if (intention !== undefined) {
    entry.intention = String(intention).trim();
  }

  await entry.save();

  res.status(200).json({
    success: true,
    message: 'Daily journal updated.',
    data: { entry },
  });
});

export const getCalendarIndicators = asyncHandler(async (req, res) => {
  const now = new Date();
  const year = req.query.year ? Number(req.query.year) : now.getFullYear();
  const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new ApiError(400, 'Valid year and month (1-12) are required.');
  }

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const { start, end } = getMonthBounds(year, month);

  const [journals, tasks, waters] = await Promise.all([
    DailyJournal.find({
      userId: req.user._id,
      date: { $regex: `^${monthPrefix}` },
    })
      .select('date mood journal intention')
      .lean(),
    Task.find({
      userId: req.user._id,
      dueDate: { $gte: start, $lte: end },
    })
      .select('dueDate')
      .lean(),
    WaterIntake.find({
      userId: req.user._id,
      date: { $regex: `^${monthPrefix}` },
      glasses: { $gt: 0 },
    })
      .select('date glasses')
      .lean(),
  ]);

  const indicators = {};

  const ensureDate = (dateKey) => {
    if (!indicators[dateKey]) {
      indicators[dateKey] = { mood: null, hasEntry: false };
    }
    return indicators[dateKey];
  };

  for (const j of journals) {
    const item = ensureDate(j.date);
    if (j.mood) {
      item.mood = j.mood;
      item.hasEntry = true;
    }
    if ((j.journal && j.journal.trim()) || (j.intention && j.intention.trim())) {
      item.hasEntry = true;
    }
  }

  for (const t of tasks) {
    if (t.dueDate) {
      const key = formatDateKey(t.dueDate);
      if (key.startsWith(monthPrefix)) {
        ensureDate(key).hasEntry = true;
      }
    }
  }

  for (const w of waters) {
    ensureDate(w.date).hasEntry = true;
  }

  res.status(200).json({
    success: true,
    data: { year, month, indicators },
  });
});
