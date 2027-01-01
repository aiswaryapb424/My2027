import mongoose from 'mongoose';

const categoryLimitSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    limit: {
      type: Number,
      required: true,
      min: 0,
    },
    limitPaise: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

const monthlyBudgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 2100,
    },
    amount: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [0, 'Budget amount cannot be negative'],
    },
    amountPaise: {
      type: Number,
      min: [0, 'Budget amount cannot be negative'],
    },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
    },
    categoryLimits: {
      type: [categoryLimitSchema],
      default: [],
    },
  },
  { timestamps: true }
);

monthlyBudgetSchema.pre('validate', function syncBudgetPaise(next) {
  if (this.amount !== undefined && this.amount !== null && !Number.isNaN(Number(this.amount))) {
    this.amountPaise = Math.round(Number(this.amount) * 100);
    this.amount = Number((this.amountPaise / 100).toFixed(2));
  }
  if (Array.isArray(this.categoryLimits)) {
    this.categoryLimits = this.categoryLimits
      .filter((item) => item && item.category && Number(item.limit) >= 0)
      .map((item) => {
        const limitPaise = Math.round(Number(item.limit) * 100);
        return {
          category: String(item.category).trim(),
          limitPaise,
          limit: Number((limitPaise / 100).toFixed(2)),
        };
      });
  }
  next();
});

monthlyBudgetSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

export const MonthlyBudget = mongoose.model('MonthlyBudget', monthlyBudgetSchema);
