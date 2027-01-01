import mongoose from 'mongoose';

export const TRANSACTION_TYPES = ['income', 'expense'];
export const PAYMENT_METHODS = ['online', 'cash'];
export const ONLINE_PAYMENT_CHANNELS = [
  'Bank Account',
  'UPI',
  'Digital Wallet',
  'Other Online',
];

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Education',
  'Shopping',
  'Entertainment',
  'Health',
  'Bills & Utilities',
  'Travel',
  'Personal Care',
  'Accommodation',
  'Subscriptions',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Part-time Work',
  'Business',
  'Allowance',
  'Gifts Received',
  'Other Income',
];

export const toPaise = (rupees) => Math.round(Number(rupees) * 100);
export const fromPaise = (paise) => Number((Number(paise || 0) / 100).toFixed(2));

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Transaction title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    type: {
      type: String,
      enum: {
        values: TRANSACTION_TYPES,
        message: 'Only income and expense transactions are supported.',
      },
      default: 'expense',
      required: true,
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
    paymentMethod: {
      type: String,
      enum: {
        values: PAYMENT_METHODS,
        message: 'Payment method must be either online or cash.',
      },
      default: 'online',
      required: true,
    },
    paymentChannel: {
      type: String,
      trim: true,
      maxlength: [50, 'Payment channel cannot exceed 50 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
      default: 'Other',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    reference: {
      type: String,
      trim: true,
      maxlength: [120, 'Reference cannot exceed 120 characters'],
      default: '',
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: [80, 'Idempotency key cannot exceed 80 characters'],
      default: undefined,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Keep integer paise and rupees synchronized on every save/validate
transactionSchema.pre('validate', function syncPaise(next) {
  if (this.amountPaise !== undefined && this.amountPaise !== null && Number.isInteger(this.amountPaise)) {
    this.amount = fromPaise(this.amountPaise);
  } else if (this.amount !== undefined && this.amount !== null && !Number.isNaN(Number(this.amount))) {
    this.amountPaise = toPaise(this.amount);
    this.amount = fromPaise(this.amountPaise);
  }
  if (this.paymentMethod === 'cash') {
    this.paymentChannel = '';
  }
  next();
});

transactionSchema.index({ userId: 1, date: -1, createdAt: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, paymentMethod: 1, type: 1 });
transactionSchema.index({ userId: 1, category: 1 });
transactionSchema.index(
  { userId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string', $gt: '' } },
  }
);

export const Expense = mongoose.model('Expense', transactionSchema);
export const Transaction = Expense;
