import mongoose from 'mongoose';
import { ONLINE_PAYMENT_CHANNELS } from '../expenses/Expense.js';

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    openingOnlinePaise: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Opening online balance cannot be negative'],
    },
    openingCashPaise: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Opening cash balance cannot be negative'],
    },
    onlineMethods: {
      type: [String],
      default: () => [...ONLINE_PAYMENT_CHANNELS],
    },
    defaultOnlineChannel: {
      type: String,
      trim: true,
      default: 'UPI',
    },
  },
  { timestamps: true }
);

export const Wallet = mongoose.model('Wallet', walletSchema);
