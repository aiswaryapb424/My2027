import { WaterIntake } from '../models/WaterIntake.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { formatDateKey } from '../utils/dateUtils.js';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const getWaterIntake = asyncHandler(async (req, res) => {
  const dateKey = req.query.date || formatDateKey();
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }

  const record = await WaterIntake.findOne({ userId: req.user._id, date: dateKey });
  const defaultGoal = req.user.preferences?.dailyWaterGoal || 8;

  const history = await WaterIntake.find({ userId: req.user._id })
    .sort({ date: -1 })
    .limit(7)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      record: record
        ? record.toObject()
        : {
            date: dateKey,
            glasses: 0,
            dailyGoal: defaultGoal,
          },
      history,
    },
  });
});

export const updateWaterIntake = asyncHandler(async (req, res) => {
  const dateKey = req.body.date || formatDateKey();
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }

  const { action, glasses, dailyGoal } = req.body;
  const userDefaultGoal = req.user.preferences?.dailyWaterGoal || 8;

  let record = await WaterIntake.findOne({ userId: req.user._id, date: dateKey });
  if (!record) {
    record = new WaterIntake({
      userId: req.user._id,
      date: dateKey,
      glasses: 0,
      dailyGoal: userDefaultGoal,
    });
  }

  if (action === 'increment') {
    record.glasses = Math.min(50, record.glasses + 1);
  } else if (action === 'decrement') {
    record.glasses = Math.max(0, record.glasses - 1);
  } else if (glasses !== undefined) {
    const parsed = Number(glasses);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 50) {
      throw new ApiError(400, 'Glasses must be a whole number between 0 and 50.');
    }
    record.glasses = parsed;
  }

  if (dailyGoal !== undefined) {
    const parsedGoal = Number(dailyGoal);
    if (!Number.isInteger(parsedGoal) || parsedGoal < 1 || parsedGoal > 30) {
      throw new ApiError(400, 'Daily goal must be a whole number between 1 and 30.');
    }
    record.dailyGoal = parsedGoal;
    // Sync user's default preference when they update daily water goal
    req.user.preferences.dailyWaterGoal = parsedGoal;
    await req.user.save();
  }

  await record.save();

  res.status(200).json({
    success: true,
    message: 'Water intake updated.',
    data: { record },
  });
});
