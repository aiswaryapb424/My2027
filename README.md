# Elevate'27

**Elevate'27** is a calm, warm, full-stack personal productivity and life-management web application for managing your vision board, daily tasks, personal notes, water intake, habits, and monthly budgets & expenses — all privately tied to your account.

## Features

- **Authentication & Privacy**: Email/password registration and login with `bcryptjs` password hashing, JWT authentication stored in `HttpOnly` cookies, protected routes, and strict per-user data isolation.
- **Dashboard**: Time-of-day greeting, live search across your tasks, notes, and habits, motivational hero banner, four live summary cards (Tasks Completed, Habit Progress, This Month's Spend, Current Streak), Today's Plan with inline task creation/completion, Vision Board preview, Upcoming tasks, and Your Life at a Glance.
- **Vision Board**: Upload, preview, replace, and delete your custom vision board image (PNG, JPG, JPEG, WEBP up to 10 MB) with `object-fit: contain` display and automatic cleanup of replaced/deleted files.
- **To-Do Workspace**: Three integrated sections — Task Checklist (with square checkboxes, priorities, due dates, and filters), Water Intake Tracker (with `+1 Glass`, Undo, editable daily goal, and history), and Personal Notepad (create, edit, save, delete notes).
- **Habit Tracker**: Custom daily or weekly habits, active/archived views, daily check-ins, 7-day interactive history, 30-day consistency grid, completion percentage, and consecutive streak tracking.
- **Budget & Expenses**: Combined monthly budget planner and expense tracker with INR (`₹`) default currency, month/year selector, category filtering, over-budget indicators, and category-wise bar charts.
- **Settings & Help**: Update display name, daily water goal, preferred currency (`INR`, `USD`, `EUR`, `GBP`), and access concise usage guidance.

## Prerequisites

- **Node.js** v18+ (tested on v24.21.0)
- **npm** v9+
- **MongoDB** (either a local MongoDB Community Server running on `127.0.0.1:27017` or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

## Environment Setup

1. Copy `backend/.env.example` to `backend/.env` (or update the existing `backend/.env`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/elevate27
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

2. If using **MongoDB Atlas**, replace `MONGODB_URI` with your Atlas connection string:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/elevate27?retryWrites=true&w=majority
```

## Installation & Quick Start

From the repository root:

```bash
npm install
npm run install:all
npm run dev
```

- **Frontend (Vite + React)**: `http://localhost:5173`
- **Backend (Express REST API)**: `http://localhost:5000`
- Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:5000`.

### Individual Scripts

- Run backend only: `npm run dev:server`
- Run frontend only: `npm run dev:client`
- Build frontend for production: `npm run build`
- Run automated API integration tests: `node backend/tests/verifyAllFlows.mjs`

## Documentation

For complete architectural details, database schemas, API endpoint reference, calculations, and verification results, see [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md).
