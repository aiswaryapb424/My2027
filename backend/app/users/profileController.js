import { WaterIntake } from '../waterIntake/WaterIntake.js';
import { ApiError, asyncHandler } from '../shared/apiError.js';
import { formatDateKey } from '../shared/dateUtils.js';

const VALID_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP']);

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toSafeObject(),
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, currency, dailyWaterGoal } = req.body;
  const user = req.user;

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      throw new ApiError(400, 'Name must be between 2 and 80 characters.');
    }
    user.name = trimmed;
  }

  if (currency !== undefined) {
    if (!VALID_CURRENCIES.has(currency)) {
      throw new ApiError(400, 'Unsupported currency. Choose INR, USD, EUR, or GBP.');
    }
    user.preferences.currency = currency;
  }

  if (dailyWaterGoal !== undefined) {
    const parsedGoal = Number(dailyWaterGoal);
    if (!Number.isInteger(parsedGoal) || parsedGoal < 1 || parsedGoal > 30) {
      throw new ApiError(400, 'Daily water goal must be a whole number between 1 and 30.');
    }
    user.preferences.dailyWaterGoal = parsedGoal;

    // Also update today's water intake record goal if one exists
    const todayKey = formatDateKey();
    await WaterIntake.findOneAndUpdate(
      { userId: user._id, date: todayKey },
      { $set: { dailyGoal: parsedGoal } }
    );
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Settings saved successfully.',
    data: {
      user: user.toSafeObject(),
    },
  });
});
