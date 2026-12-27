import { Router } from 'express';
import {
  deleteVisionBoard,
  getVisionBoard,
  uploadOrReplaceVisionBoard,
} from '../controllers/visionBoardController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadVisionBoardImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', getVisionBoard);
router.post('/', uploadVisionBoardImage.single('image'), uploadOrReplaceVisionBoard);
router.put('/', uploadVisionBoardImage.single('image'), uploadOrReplaceVisionBoard);
router.delete('/', deleteVisionBoard);

export default router;
