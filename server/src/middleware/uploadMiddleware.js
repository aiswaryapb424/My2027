import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { ApiError } from '../utils/apiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
export const VISION_BOARDS_DIR = path.join(UPLOADS_ROOT, 'vision-boards');

// Ensure upload directories exist
fs.mkdirSync(VISION_BOARDS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(VISION_BOARDS_DIR, { recursive: true });
    cb(null, VISION_BOARDS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.png';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const userIdPart = req.user?._id ? req.user._id.toString() : 'user';
    cb(null, `vb-${userIdPart}-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new ApiError(400, 'Only PNG, JPG, JPEG, and WEBP image files are allowed.'));
  }
  return cb(null, true);
};

export const uploadVisionBoardImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

export const safeDeleteFile = (filePath) => {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(UPLOADS_ROOT) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch (err) {
    console.warn(`[Upload] Failed to delete file ${filePath}: ${err.message}`);
  }
};
