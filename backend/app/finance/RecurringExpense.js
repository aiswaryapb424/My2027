import mongoose from 'mongoose';
import { PAYMENT_METHODS, fromPaise, toPaise } from '../expenses/Expense.js';

const recurringExpenseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Recurring expense title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    amountPaise: {
      type: Number,
      min: [1, 'Amount must be at least 1 paise'],
    },
    category: {
      type: String,
      required: true,
      trim: true,
      default: 'Subscriptions',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'online',
    },
    paymentChannel: {
      type: String,
      trim: true,
      default: 'UPI',
    },
    frequency: {
      type: String,
      enum: ['monthly', 'weekly', 'yearly'],
      default: 'monthly',
    },
    dueDay: {
      type: Number,
      min: 1,
      max: 31,
      default: 1,
    },
    nextDueDate: {
      type: Date,
      required: true,
    },
    lastPaidDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

recurringExpenseSchema.pre('validate', function syncRecurringPaise(next) {
  if (this.amount !== undefined && this.amount !== null && !Number.isNaN(Number(this.amount))) {
    this.amountPaise = toPaise(this.amount);
    this.amount = fromPaise(this.amountPaise);
  }
  if (this.paymentMethod === 'cash') {
    this.paymentChannel = '';
  }
  next();
});

recurringExpenseSchema.index({ userId: 1, isActive: 1, nextDueDate: 1 });

export const RecurringExpense = mongoose.model('RecurringExpense', recurringExpenseSchema);
