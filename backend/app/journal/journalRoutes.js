import { Router } from 'express';
import {
  getCalendarIndicators,
  getJournalByDate,
  upsertJournalEntry,
} from './journalController.js';
import { requireAuth } from '../auth/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', getJournalByDate);
router.put('/', upsertJournalEntry);
router.get('/calendar', getCalendarIndicators);

export default router;
