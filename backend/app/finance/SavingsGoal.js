import mongoose from 'mongoose';
import { fromPaise, toPaise } from '../expenses/Expense.js';

const savingsGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be greater than 0'],
    },
    targetPaise: {
      type: Number,
      min: 1,
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, 'Saved amount cannot be negative'],
    },
    currentPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

savingsGoalSchema.pre('validate', function syncGoalPaise(next) {
  if (this.targetAmount !== undefined && this.targetAmount !== null) {
    this.targetPaise = toPaise(this.targetAmount);
    this.targetAmount = fromPaise(this.targetPaise);
  }
  if (this.currentAmount !== undefined && this.currentAmount !== null) {
    this.currentPaise = toPaise(this.currentAmount);
    this.currentAmount = fromPaise(this.currentPaise);
  }
  next();
});

savingsGoalSchema.index({ userId: 1, createdAt: -1 });

export const SavingsGoal = mongoose.model('SavingsGoal', savingsGoalSchema);
