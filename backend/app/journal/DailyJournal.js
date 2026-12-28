import mongoose from 'mongoose';

export const VALID_MOODS = ['happy', 'calm', 'sad', 'stressed', 'tired', 'excited', 'okay'];

const dailyJournalSchema = new mongoose.Schema(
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
    mood: {
      type: String,
      enum: [...VALID_MOODS, null],
      default: null,
    },
    journal: {
      type: String,
      maxlength: [10000, 'Journal entry cannot exceed 10000 characters'],
      default: '',
    },
    intention: {
      type: String,
      maxlength: [300, 'Daily intention cannot exceed 300 characters'],
      default: '',
    },
    journalSavedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

dailyJournalSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DailyJournal = mongoose.model('DailyJournal', dailyJournalSchema);
