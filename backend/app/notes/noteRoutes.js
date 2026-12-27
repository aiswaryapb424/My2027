import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNoteById,
  listNotes,
  updateNote,
} from './noteController.js';
import { requireAuth } from '../auth/authMiddleware.js';
import { validateObjectId } from '../shared/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', listNotes);
router.post('/', createNote);
router.get('/:id', validateObjectId('id'), getNoteById);
router.put('/:id', validateObjectId('id'), updateNote);
router.delete('/:id', validateObjectId('id'), deleteNote);

export default router;
