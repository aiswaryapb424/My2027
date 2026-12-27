import mongoose from 'mongoose';

const waterIntakeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    glasses: {
      type: Number,
      default: 0,
      min: [0, 'Glasses cannot be negative'],
      max: [50, 'Glasses cannot exceed 50'],
    },
    dailyGoal: {
      type: Number,
      default: 8,
      min: [1, 'Daily goal must be at least 1'],
      max: [30, 'Daily goal cannot exceed 30'],
    },
  },
  { timestamps: true }
);

waterIntakeSchema.index({ userId: 1, date: 1 }, { unique: true });

export const WaterIntake = mongoose.model('WaterIntake', waterIntakeSchema);
