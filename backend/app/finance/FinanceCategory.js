import mongoose from 'mongoose';
import { TRANSACTION_TYPES } from '../expenses/Expense.js';

const financeCategorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [60, 'Category name cannot exceed 60 characters'],
    },
    nameLower: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
    },
  },
  { timestamps: true }
);

financeCategorySchema.pre('validate', function syncNameLower(next) {
  if (this.name) {
    this.nameLower = this.name.trim().toLowerCase();
  }
  next();
});

financeCategorySchema.index({ userId: 1, type: 1, nameLower: 1 }, { unique: true });

export const FinanceCategory = mongoose.model('FinanceCategory', financeCategorySchema);
