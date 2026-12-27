import { Note } from '../models/Note.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const listNotes = asyncHandler(async (req, res) => {
  const notes = await Note.find({ userId: req.user._id }).sort({ updatedAt: -1 });
  res.status(200).json({
    success: true,
    data: { notes },
  });
});

export const createNote = asyncHandler(async (req, res) => {
  const { title, content } = req.body;
  if (!title || !title.trim()) {
    throw new ApiError(400, 'Note title is required.');
  }

  const note = await Note.create({
    userId: req.user._id,
    title: title.trim(),
    content: content !== undefined ? String(content) : '',
  });

  res.status(201).json({
    success: true,
    message: 'Note saved.',
    data: { note },
  });
});

export const getNoteById = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, userId: req.user._id });
  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }
  res.status(200).json({
    success: true,
    data: { note },
  });
});

export const updateNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, userId: req.user._id });
  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }

  const { title, content } = req.body;
  if (title !== undefined) {
    if (!String(title).trim()) {
      throw new ApiError(400, 'Note title cannot be empty.');
    }
    note.title = String(title).trim();
  }
  if (content !== undefined) {
    note.content = String(content);
  }

  await note.save();

  res.status(200).json({
    success: true,
    message: 'Note updated.',
    data: { note },
  });
});

export const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Note deleted.',
  });
});
