import { VisionBoard } from '../models/VisionBoard.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { safeDeleteFile } from '../middleware/uploadMiddleware.js';

export const getVisionBoard = asyncHandler(async (req, res) => {
  const board = await VisionBoard.findOne({ userId: req.user._id });
  res.status(200).json({
    success: true,
    data: { visionBoard: board || null },
  });
});

export const uploadOrReplaceVisionBoard = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select a valid image file (PNG, JPG, JPEG, or WEBP).');
  }

  const imageUrl = `/uploads/vision-boards/${req.file.filename}`;
  const existing = await VisionBoard.findOne({ userId: req.user._id });
  const previousFilePath = existing?.filePath;

  let visionBoard;
  if (existing) {
    existing.imageUrl = imageUrl;
    existing.filePath = req.file.path;
    existing.originalFileName = req.file.originalname;
    existing.mimeType = req.file.mimetype;
    existing.fileSize = req.file.size;
    existing.uploadedAt = new Date();
    visionBoard = await existing.save();

    // Safely delete old file after DB update succeeds
    if (previousFilePath && previousFilePath !== req.file.path) {
      safeDeleteFile(previousFilePath);
    }
  } else {
    visionBoard = await VisionBoard.create({
      userId: req.user._id,
      imageUrl,
      filePath: req.file.path,
      originalFileName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedAt: new Date(),
    });
  }

  res.status(existing ? 200 : 201).json({
    success: true,
    message: existing ? 'Vision board updated.' : 'Vision board uploaded.',
    data: { visionBoard },
  });
});

export const deleteVisionBoard = asyncHandler(async (req, res) => {
  const existing = await VisionBoard.findOneAndDelete({ userId: req.user._id });
  if (!existing) {
    throw new ApiError(404, 'No vision board found to delete.');
  }

  safeDeleteFile(existing.filePath);

  res.status(200).json({
    success: true,
    message: 'Vision board deleted.',
  });
});
