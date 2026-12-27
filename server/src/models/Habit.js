import mongoose from 'mongoose';

const habitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Habit name is required'],
      trim: true,
      maxlength: [120, 'Habit name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    category: {
      type: String,
      trim: true,
      maxlength: [50, 'Category cannot exceed 50 characters'],
      default: 'Personal Growth',
    },
    targetFrequency: {
      type: {
        type: String,
        enum: ['daily', 'weekly'],
        default: 'daily',
      },
      daysOfWeek: {
        type: [Number],
        default: [0, 1, 2, 3, 4, 5, 6],
      },
      daysPerWeek: {
        type: Number,
        min: 1,
        max: 7,
        default: 7,
      },
    },
    reminderTime: {
      type: String,
      trim: true,
      default: '',
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

habitSchema.index({ userId: 1, isArchived: 1 });

export const Habit = mongoose.model('Habit', habitSchema);
