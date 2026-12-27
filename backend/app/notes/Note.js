import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: [150, 'Note title cannot exceed 150 characters'],
    },
    content: {
      type: String,
      default: '',
      maxlength: [10000, 'Note content cannot exceed 10000 characters'],
    },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, updatedAt: -1 });

export const Note = mongoose.model('Note', noteSchema);
