# Elevate'27 — Project Documentation

## 1. Project Title & Overview

**Elevate'27** is a full-stack personal productivity and life-management web application designed as a calm, warm, and organised private workspace. Every record — tasks, notes, water intake, habits, vision board images, monthly budgets, and expenses — is stored in MongoDB and strictly scoped to the authenticated user.

---

## 2. Project Goals & Modules

- **Authentication**: Secure email/password registration, login, session persistence via `HttpOnly` JWT cookies, and logout.
- **Dashboard**: Default landing page after authentication, aggregating real-time metrics from every module with zero hardcoded or fabricated figures.
- **Vision Board**: Upload, preview, replace, and delete an externally designed vision board image (e.g., from Canva).
- **To-Do**: Unified daily productivity page containing a Task Checklist, Water Intake Tracker, and Personal Notepad.
- **Habit Tracker**: Custom daily/weekly habit management with 7-day history, 30-day consistency grid, completion rate, and consecutive streak calculation.
- **Budget & Expenses**: Single combined personal finance module with per-month budgets, expense CRUD, category filters, and category-wise spending visualisation.
- **Settings**: Manage display name, view email address, configure daily water goal, choose preferred currency (`INR ₹` default), and sign out.
- **Help**: Concise guide explaining Elevate'27 and each module.

---

## 3. Design System & Exact Colour Palette

| Colour Name | Hex Code | Usage |
|---|---|---|
| Deep burgundy | `#531B24` | Sidebar background, primary buttons, strong headings |
| Muted wine | `#6A2931` | Active navigation highlight, accents, progress bars, icons |
| Warm taupe | `#C6B7A2` | Secondary borders, muted details, subtle dividers |
| Soft beige | `#E7D8C3` | Soft panels, icon badges, category pills, progress tracks |
| Warm ivory | `#F3ECE2` | Main page background and light canvas surfaces |

- **Typography**: `Cormorant Garamond` (editorial serif) for prominent headings, brand wordmark, and motivational quotes; `DM Sans` (clean sans-serif) for body text, controls, and data tables.
- **Visual Details**: Delicate inline SVG botanical motifs (`BotanicalAccent.jsx`), rounded corners, subtle shadows, square checkboxes (`.elevate-checkbox`), accessible focus rings, and a responsive mobile drawer navigation.

---

## 4. Technology Stack & Rationale

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React 19, Vite 6 | Fast component-based UI and instant HMR with built-in `/api` and `/uploads` proxy |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) | Consistent design tokens, responsive grids, minimal CSS bundle |
| Routing | React Router v7 | Client-side navigation with `ProtectedRoute` and `GuestRoute` guards |
| HTTP Client | Axios | Clean centralized API client with `withCredentials: true` for `HttpOnly` cookies |
| Charts & Icons | Recharts, Lucide React | Responsive category bar charts and consistent minimal iconography |
| Backend | Node.js, Express.js | Modular REST API with clean MVC + service-layer separation |
| Database & ODM | MongoDB, Mongoose 8 | Flexible schema modeling with strict validation and compound indexes |
| Auth & Security | `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `helmet`, `cors` | Salted password hashing, `HttpOnly` JWT cookies, secure headers, strict CORS |
| File Uploads | Multer | Server-side MIME type and 10 MB file size validation for vision board images |
| Dev Runner | `concurrently`, `nodemon` | Single root `npm run dev` starts both Express API and Vite frontend |

---

## 5. Final Folder Structure

```text
/
├── package.json
├── README.md
├── PROJECT_DOCUMENTATION.md
├── .env.example
├── .gitignore
├── client/
│   ├── package.json
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── styles/index.css
│       ├── services/api.js
│       ├── utils/formatters.js
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── ToastContext.jsx
│       ├── routes/ProtectedRoute.jsx
│       ├── layouts/AppLayout.jsx
│       ├── components/
│       │   ├── BotanicalAccent.jsx
│       │   ├── ConfirmModal.jsx
│       │   ├── EmptyState.jsx
│       │   └── LoadingSpinner.jsx
│       └── pages/
│           ├── Login/LoginPage.jsx
│           ├── Register/RegisterPage.jsx
│           ├── Dashboard/DashboardPage.jsx
│           ├── VisionBoard/VisionBoardPage.jsx
│           ├── Todo/TodoPage.jsx
│           ├── HabitTracker/HabitTrackerPage.jsx
│           ├── BudgetExpenses/BudgetExpensesPage.jsx
│           ├── Settings/SettingsPage.jsx
│           └── Help/HelpPage.jsx
└── server/
    ├── package.json
    ├── .env.example
    ├── src/
    │   ├── server.js
    │   ├── app.js
    │   ├── config/
    │   │   ├── env.js
    │   │   └── db.js
    │   ├── models/
    │   │   ├── User.js
    │   │   ├── VisionBoard.js
    │   │   ├── Task.js
    │   │   ├── Note.js
    │   │   ├── Habit.js
    │   │   ├── HabitCompletion.js
    │   │   ├── WaterIntake.js
    │   │   ├── MonthlyBudget.js
    │   │   └── Expense.js
    │   ├── middleware/
    │   │   ├── authMiddleware.js
    │   │   ├── errorMiddleware.js
    │   │   ├── uploadMiddleware.js
    │   │   └── validateObjectId.js
    │   ├── services/
    │   │   ├── habitService.js
    │   │   └── dashboardService.js
    │   ├── controllers/
    │   │   ├── authController.js
    │   │   ├── profileController.js
    │   │   ├── dashboardController.js
    │   │   ├── taskController.js
    │   │   ├── noteController.js
    │   │   ├── visionBoardController.js
    │   │   ├── habitController.js
    │   │   ├── waterIntakeController.js
    │   │   ├── budgetController.js
    │   │   └── expenseController.js
    │   ├── routes/
    │   │   ├── authRoutes.js
    │   │   ├── profileRoutes.js
    │   │   ├── dashboardRoutes.js
    │   │   ├── taskRoutes.js
    │   │   ├── noteRoutes.js
    │   │   ├── visionBoardRoutes.js
    │   │   ├── habitRoutes.js
    │   │   ├── waterIntakeRoutes.js
    │   │   ├── budgetRoutes.js
    │   │   └── expenseRoutes.js
    │   └── utils/
    │       ├── apiError.js
    │       └── dateUtils.js
    ├── tests/
    │   └── verifyAllFlows.mjs
    └── uploads/ (gitignored, created automatically)
```

---

## 6. Frontend Pages, Routing & Data Flow

- **State Management**:
  - `AuthContext` manages the authenticated user profile and restores sessions on load via `GET /api/auth/me`.
  - `ToastContext` provides non-intrusive feedback toasts for all create, update, delete, and error events.
- **Route Guards**:
  - `ProtectedRoute` redirects unauthenticated visitors to `/login`.
  - `GuestRoute` redirects authenticated users from `/login` or `/register` directly to `/dashboard`.
- **Cross-Module Sync**: All pages read and write directly to the Express REST API backed by MongoDB, so toggling a task on Dashboard immediately reflects on To-Do, updating currency or water goal in Settings reflects across Dashboard, To-Do, and Budget & Expenses, and replacing a Vision Board updates the Dashboard preview automatically.

---

## 7. Backend Architecture & Middleware

- **Layered Architecture**: `routes` -> `middleware` -> `controllers` -> `services` -> `models`.
- **Middleware**:
  - `requireAuth` (`authMiddleware.js`): Extracts JWT from the `elevate27_token` `HttpOnly` cookie (or `Bearer` header), verifies signature, loads user, and attaches `req.user`.
  - `validateObjectId`: Rejects malformed MongoDB IDs with `400 Bad Request`.
  - `uploadVisionBoardImage` (`uploadMiddleware.js`): Multer disk storage validating MIME type (`image/png`, `image/jpeg`, `image/webp`), extension, and 10 MB size limit.
  - `errorHandler` (`errorMiddleware.js`): Centralised error handler formatting `ApiError`, Mongoose validation/cast/duplicate key errors, and Multer errors into consistent `{ success: false, message }` JSON responses.

---

## 8. MongoDB Connection & Schemas

Connected via Mongoose in `server/src/config/db.js` using `MONGODB_URI`.

- **User**: `name`, `email` (unique, indexed), `passwordHash` (`select: false`), `preferences: { currency, dailyWaterGoal }`, timestamps.
- **VisionBoard**: `userId` (unique, indexed), `imageUrl`, `filePath`, `originalFileName`, `mimeType`, `fileSize`, `uploadedAt`.
- **Task**: `userId`, `title`, `description`, `dueDate`, `dueTime`, `priority` (`High`|`Medium`|`Low`), `category`, `isCompleted`, `completedAt`, timestamps. Indexed on `{ userId, dueDate }` and `{ userId, isCompleted }`.
- **Note**: `userId`, `title`, `content`, timestamps. Indexed on `{ userId, updatedAt }`.
- **Habit**: `userId`, `name`, `description`, `category`, `targetFrequency: { type, daysOfWeek, daysPerWeek }`, `reminderTime`, `isArchived`, timestamps.
- **HabitCompletion**: `userId`, `habitId`, `date` (`YYYY-MM-DD`), `completedAt`. Unique compound index on `{ habitId: 1, date: 1 }`.
- **WaterIntake**: `userId`, `date` (`YYYY-MM-DD`), `glasses`, `dailyGoal`, timestamps. Unique compound index on `{ userId: 1, date: 1 }`.
- **MonthlyBudget**: `userId`, `month`, `year`, `amount`, `currency`, timestamps. Unique compound index on `{ userId: 1, year: 1, month: 1 }`.
- **Expense**: `userId`, `title`, `amount`, `category`, `date`, `notes`, timestamps. Indexed on `{ userId: 1, date: -1 }`.

---

## 9. API Endpoints

All endpoints except `/api/health`, `/api/auth/register`, `/api/auth/login`, and `/api/auth/logout` require authentication (`requireAuth`) and strictly filter queries by `req.user._id`.

| Module | Method & Path | Purpose |
|---|---|---|
| Health | `GET /api/health` | Service health check |
| Auth | `POST /api/auth/register` | Create new user (bcrypt-hashed password) |
| Auth | `POST /api/auth/login` | Authenticate user and set `HttpOnly` JWT cookie |
| Auth | `POST /api/auth/logout` | Clear authentication cookie |
| Auth | `GET /api/auth/me` | Return current authenticated user |
| Profile | `GET /api/profile`, `PUT /api/profile` | Get or update name, currency, and daily water goal |
| Dashboard | `GET /api/dashboard/summary` | Aggregated real-time stats and previews across all modules |
| Dashboard | `GET /api/dashboard/search?q=...` | Search current user's tasks, notes, and habits |
| Tasks | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id` | Full task CRUD with `all`/`today`/`upcoming`/`completed` filters |
| Notes | `GET/POST /api/notes`, `GET/PUT/DELETE /api/notes/:id` | Personal notepad CRUD |
| Vision Board | `GET/POST/PUT/DELETE /api/vision-board` | Fetch, upload, replace, or delete user's vision board image |
| Habits | `GET/POST /api/habits`, `GET/PUT/DELETE /api/habits/:id` | Habit CRUD with archive support and computed stats |
| Habits | `POST/GET /api/habits/:id/completions` | Toggle daily completion (prevents duplicates) & list history |
| Water Intake | `GET/POST/PUT /api/water-intake` | Fetch today/history, increment/decrement glasses, update goal |
| Budgets | `GET/POST /api/budgets`, `PUT /api/budgets/:id` | Fetch or upsert monthly budget by month & year |
| Expenses | `GET/POST /api/expenses`, `GET/PUT/DELETE /api/expenses/:id` | Expense CRUD, month/category filtering, category totals & summary |

---

## 10. Authentication & Session Flow

1. **Register**: Client validates fields -> `POST /api/auth/register` hashes password with `bcryptjs` (12 salt rounds) -> stores `passwordHash` -> redirects user to `/login` with confirmation banner.
2. **Login**: `POST /api/auth/login` compares password against `passwordHash` -> signs JWT (`sub: user._id`) -> sets `HttpOnly`, `SameSite=Lax` cookie `elevate27_token` -> redirects to `/dashboard`.
3. **Session Persistence**: On page refresh, `AuthContext` calls `GET /api/auth/me` with credentials; if valid, session stays active.
4. **Logout**: `POST /api/auth/logout` clears the cookie -> clears user state -> redirects to `/login`.

---

## 11. Vision Board Upload, Replace & Delete Flow

1. User selects a PNG, JPG, JPEG, or WEBP file (validated client-side for type and <= 10 MB) and sees an immediate local preview.
2. Clicking **Save Vision Board** sends `multipart/form-data` (`image` field) to `POST /api/vision-board` (or `PUT /api/vision-board` when replacing).
3. Multer validates MIME type, extension, and size (10 MB max) and writes to `server/uploads/vision-boards/`.
4. MongoDB stores metadata (`imageUrl`, `filePath`, `originalFileName`, `mimeType`, `fileSize`).
5. On replace or delete, `safeDeleteFile()` removes the previous file from disk safely within `UPLOADS_ROOT`.

---

## 12. Dashboard Calculations & Module Integration

- **Tasks Completed**: Count of tasks due today where `isCompleted === true` divided by total tasks due today.
- **Habit Progress**: Active habits completed today divided by total active habits (`null` when 0 habits exist).
- **This Month's Spend**: Exact sum of `Expense.amount` within the current calendar month, compared against `MonthlyBudget` for the same month/year.
- **Current Streak**: Consecutive days ending today (or yesterday if today is not yet logged) with at least one active habit completion.
- **Your Life at a Glance**: Computes Productivity (today's tasks), Health & Hydration (today's water intake vs goal), Finance (budget usage %), and Personal Growth (today's habit completion %), showing a neutral "Not tracked" state when no records exist yet.

---

## 13. Environment Variables

Defined in `.env.example` and `server/.env.example`:

- `PORT` (default `5000`)
- `NODE_ENV` (`development` | `production`)
- `MONGODB_URI` (local MongoDB or MongoDB Atlas connection string)
- `JWT_SECRET` (long random signing secret, never committed)
- `JWT_EXPIRES_IN` (default `7d`)
- `CLIENT_URL` (default `http://localhost:5173`)

---

## 14. Installation & Run Commands

```bash
# 1. Install dependencies (root, server, and client)
npm install
npm run install:all

# 2. Configure server/.env with your MONGODB_URI and JWT_SECRET

# 3. Start both backend and frontend concurrently from repository root
npm run dev
```

- Frontend URL: `http://localhost:5173`
- Backend URL: `http://localhost:5000`

---

## 15. Testing Performed & Results

1. **Frontend Production Build (`npm run build`)**: **PASSED** — `vite build` transformed 2,088 modules and produced `client/dist/index.html`, CSS, and JS bundles with zero errors.
2. **Root Concurrent Startup (`npm run dev`)**: **PASSED** — Verified `concurrently` launches both `[SERVER]` (`nodemon src/server.js`) and `[CLIENT]` (`Vite v6.4.6` listening on `http://localhost:5173/`).
3. **Express API, Auth Guard, Validation & Error Handling Smoke Test**: **PASSED** — Loaded full `server/src/app.js` with all 10 route modules and verified:
   - `GET /api/health` -> `200 OK` (`{ success: true }`)
   - `GET /api/dashboard/summary` (unauthenticated) -> `401 Unauthorized`
   - `POST /api/auth/register` (empty payload) -> `400 Bad Request`
   - `GET /api/unknown` -> `404 Not Found`
4. **MongoDB Connectivity Check**: Local MongoDB was not running on `127.0.0.1:27017` (`ECONNREFUSED`), and `mongodb-memory-server` encountered a Windows `spawn UNKNOWN` error when launching its downloaded `mongod` binary. Therefore, live database CRUD flows have **not** been executed against a running MongoDB instance yet. Once you start local MongoDB or configure a MongoDB Atlas URI in `server/.env`, you can run the included 18-point integration suite with:
   ```bash
   TEST_MONGODB_URI="<your_test_db_uri>" node server/tests/verifyAllFlows.mjs
   ```

---

## 16. Known Limitations & Future Improvements

- **Local MongoDB Setup Required**: A local `mongod` service was not running on `127.0.0.1:27017` in the build environment; users should start local MongoDB or configure a MongoDB Atlas URI in `server/.env` before running `npm run dev` for persistent data.
- **Cloud Object Storage**: Vision board images currently store on local disk (`server/uploads/vision-boards/`); the upload middleware is modularised so Cloudinary or S3 can be plugged in for cloud deployments.
- **Code Splitting**: Client bundle can be further optimised with route-level `React.lazy()` code splitting (especially for Recharts on Budget & Expenses).
