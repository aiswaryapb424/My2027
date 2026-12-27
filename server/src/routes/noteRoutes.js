import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNoteById,
  listNotes,
  updateNote,
} from '../controllers/noteController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', listNotes);
router.post('/', createNote);
router.get('/:id', validateObjectId('id'), getNoteById);
router.put('/:id', validateObjectId('id'), updateNote);
router.delete('/:id', validateObjectId('id'), deleteNote);

export default router;
