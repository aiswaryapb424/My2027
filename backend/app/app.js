import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config.js';
import { UPLOADS_ROOT } from './shared/uploadMiddleware.js';
import { errorHandler, notFoundHandler } from './shared/errorMiddleware.js';

import authRoutes from './auth/authRoutes.js';
import profileRoutes from './users/profileRoutes.js';
import dashboardRoutes from './dashboard/dashboardRoutes.js';
import taskRoutes from './tasks/taskRoutes.js';
import noteRoutes from './notes/noteRoutes.js';
import visionBoardRoutes from './visionBoard/visionBoardRoutes.js';
import habitRoutes from './habits/habitRoutes.js';
import waterIntakeRoutes from './waterIntake/waterIntakeRoutes.js';
import budgetRoutes from './budgets/budgetRoutes.js';
import expenseRoutes from './expenses/expenseRoutes.js';
import financeRoutes from './finance/financeRoutes.js';
import journalRoutes from './journal/journalRoutes.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploaded vision board images
app.use('/uploads', express.static(UPLOADS_ROOT));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: "Elevate'27 API",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/vision-board', visionBoardRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/water-intake', waterIntakeRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/journal', journalRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
