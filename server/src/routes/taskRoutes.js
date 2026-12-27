import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(requireAuth);
router.get('/', listTasks);
router.post('/', createTask);
router.get('/:id', validateObjectId('id'), getTaskById);
router.put('/:id', validateObjectId('id'), updateTask);
router.delete('/:id', validateObjectId('id'), deleteTask);

export default router;
