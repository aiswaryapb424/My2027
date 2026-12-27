# Elevate'27 — Full-Stack Personal Productivity Website
## Complete Google Antigravity Build Prompt

Copy the entire prompt below into Google Antigravity. Attach the two reference images (the dashboard UI screenshot and the five-colour palette image) to the same Antigravity conversation.

---

# MASTER PROMPT

Act as an experienced full-stack software engineer, system architect, and UI/UX designer. Build a complete, functional, responsive personal productivity and life-management website named **Elevate'27**.

The website is a personal space for managing my vision, goals, daily tasks, habits, water intake, budget, and expenses. It should feel like a calm, motivating, elegant personal workspace. This is a real full-stack application, not just a static UI prototype.

## 1. First inspect my existing GitHub repository

I have already created a GitHub repository and opened/cloned it in Antigravity.

Before writing code:
- Inspect the entire existing repository structure and identify the current framework, files, dependencies, and existing work.
- Do not delete, replace, or overwrite existing files without checking their purpose.
- Reuse suitable existing code and configuration.
- If the repository is empty, initialise the project using the stack and structure below.
- Tell me briefly what you found and what you plan to create.
- Then implement the project in stages, testing each stage before proceeding.
- Do not stop after producing a visual frontend. Complete the backend, database, authentication, file upload, and functional integrations.

## 2. Website identity and design references

**Website name: Elevate'27**

Use the two attached images as the design references:
1. The first image is the dashboard UI reference. Follow its overall layout, proportions, visual hierarchy, sidebar, cards, panels, and warm aesthetic.
2. The second image is the exact colour palette. Use these colour values throughout the website.

### Exact colour palette

| Colour name | Hex code | Usage |
|---|---|---|
| Deep burgundy | `#531B24` | Sidebar, primary buttons, strong headings |
| Muted wine | `#6A2931` | Active navigation, accents, icons |
| Warm taupe | `#C6B7A2` | Secondary text, borders, muted details |
| Soft beige | `#E7D8C3` | Cards, panels, soft backgrounds |
| Warm ivory | `#F3ECE2` | Main page background and light surfaces |

Do not replace these with a completely different colour scheme. You may use carefully chosen tints, transparency, and neutral shades derived from this palette, but the five colours above must remain the core theme.

### Visual style requirements
- Elegant, minimal, warm, soft, organised, and personal.
- Use a deep burgundy sidebar similar to the reference.
- Use ivory/beige main backgrounds and cards.
- Use rounded corners, subtle shadows, delicate borders, and consistent spacing.
- Use attractive serif typography for prominent headings and a clean, readable sans-serif font for body text.
- Use tasteful botanical/floral line-art details sparingly, where appropriate.
- Use simple, consistent icons.
- Use subtle hover states and transitions, not distracting animations.
- Avoid neon colours, overly bright gradients, clutter, excessive decoration, and generic corporate dashboard styling.
- Maintain a consistent design system across every page.
- Make the interface responsive for desktop, tablet, and mobile. On mobile, use a collapsible navigation drawer or compact bottom navigation.
- Ensure readable text contrast, accessible labels, visible keyboard focus, and usable controls.

Do not copy the sample user's name, greeting, dates, tasks, financial values, streaks, or statistics from the screenshot. All such content must belong to the actual signed-in user and be calculated from saved data. Use helpful empty states when no data exists.

## 3. Technology stack

Use the following stack unless the existing repository already has a working equivalent. If you need to change a choice, explain why before doing so.

### Frontend
- React
- Vite
- Tailwind CSS for styling
- React Router for page navigation
- Axios for API communication
- Reusable components and a clean component structure

### Backend
- Node.js
- Express.js
- REST API architecture
- Mongoose ODM

### Database
- MongoDB
- Use MongoDB Atlas or a local MongoDB instance, configured through environment variables.

### Authentication and security
- Email and password registration/login.
- bcrypt for password hashing.
- JWT-based authentication.
- Prefer secure HttpOnly cookies for storing the authentication token.
- Protected frontend routes and protected backend API endpoints.
- User-specific database records: one user must never be able to access another user's data.
- Validate inputs on both frontend and backend.
- Never store plain-text passwords or expose secrets in frontend code.

### Development command
The complete application must start from the root of the repository using:

```bash
npm run dev
```

This command must start both the React/Vite frontend and Express backend. Use `concurrently` or an equivalent reliable solution. Configure Vite's proxy so frontend requests to `/api` reach the backend.

## 4. Authentication pages

Create a polished login page for Elevate'27.

### Login page
- Email address input.
- Password input.
- Show/hide password control.
- Login button.
- Input validation.
- Loading state while authenticating.
- Clear error message for invalid credentials or server errors.
- Link to the registration page.
- Consistent Elevate'27 branding and colour palette.

### Registration page
- Name.
- Email address.
- Password.
- Confirm password.
- Validate email and password fields.
- Check that password and confirm password match.
- Hash the password on the backend using bcrypt.
- Prevent duplicate accounts using a unique email constraint.
- Display success/error feedback.

### Authentication behaviour
- After successful registration, allow the user to log in.
- After successful login, redirect to the **Dashboard**.
- Dashboard must be the default page after authentication.
- If a logged-out user tries to access any protected page, redirect them to Login.
- Maintain the authenticated session safely across refreshes.
- Include logout functionality.
- On logout, clear the authentication cookie/session and redirect to Login.
- Provide a protected `/api/auth/me` endpoint to retrieve the current user's profile/session status.

## 5. Main application layout and sidebar navigation

After login, show a persistent left sidebar on desktop, inspired by the attached dashboard screenshot.

The sidebar must display:
- Elevate'27 logo/wordmark.
- A short tagline such as **“Grow a little every day.”**
- Dashboard
- Vision Board
- To-Do
- Habit Tracker
- Budget & Expenses
- Settings
- Help

Requirements:
- Each item must navigate to its correct page using React Router.
- Highlight the currently active navigation item.
- Use icons consistently.
- Keep the sidebar visible on desktop.
- On mobile, make it a responsive drawer or bottom navigation.
- Include the user's profile/avatar area and logout access.
- Keep navigation styling consistent with the reference screenshot.

## 6. Dashboard — default page after login

The Dashboard is the first page shown after successful authentication. Use the first attached screenshot as the primary reference for its overall layout and composition.

### A. Top header
Include:
- A dynamic greeting based on the time of day, such as Good morning, Good afternoon, or Good evening.
- The signed-in user's name.
- A short motivating subtitle.
- A search bar with a useful search function for the user's own tasks, notes, and habits.
- Notification and profile controls. Do not display fake notifications. If there are no notifications, show an appropriate empty state.

### B. Motivational hero banner
- A wide, attractive banner inspired by the scenic hero section in the screenshot.
- Display a motivational quote and a small attribution such as Elevate'27.
- Use a locally maintained set of quotes or an editable quote. No external API is required.
- Maintain the burgundy, beige, and ivory aesthetic.

### C. Four summary cards
Create four cards similar to the screenshot:

1. **Tasks Completed**
   - Show completed tasks out of total tasks for the current day.
   - Show a completion percentage or progress indicator.

2. **Goals / Habit Progress**
   - Show progress based on the user's actual habit completion or configured goals.
   - Do not invent a percentage if there is no data.

3. **This Month's Spend**
   - Show total expenses for the current month in Indian Rupees (₹) by default.
   - Show remaining budget if a monthly budget has been configured.

4. **Current Streak**
   - Show the user's current habit streak, calculated from actual habit completion records.
   - Do not hardcode a streak.

### D. Main dashboard panels

Arrange the following panels in a layout inspired by the screenshot.

**1. Today's Plan**
- Display tasks due today.
- Each task must have a square checkbox.
- Allow the user to mark a task complete or incomplete directly from the Dashboard.
- Include an Add Task action.
- Changes must immediately update the To-Do page and dashboard summary.

**2. Vision Board preview**
- Show a preview of the user's currently uploaded vision-board image.
- Include a View All or View Vision Board link.
- If no image has been uploaded, show a designed empty state with an Upload Vision Board action.
- Do not use a sample image as if it were the user's own board.

**3. Upcoming**
- Display upcoming tasks and relevant reminders based on actual saved data.
- Include dates and times only when supplied by the user.
- Do not invent calendar events.
- If there is nothing upcoming, show a friendly empty state.

**4. Your Life at a Glance**
Show progress summaries for areas such as:
- Productivity
- Health & Fitness
- Finance
- Personal Growth

Use actual available data from tasks, habits, water intake, budgets, and expenses. Where there is insufficient data, show a neutral empty or not-yet-tracked state instead of fabricated progress.

**5. Encouraging footer/card**
- Include a small motivational message such as “A little progress every day…”
- Keep it visually consistent with the sample design.

### Dashboard data rules
- All statistics must come from the database.
- Do not hardcode example totals, spending, task completion, habit progress, or streaks.
- Dashboard task completion must update the same task record used by the To-Do page.
- Dashboard spending must match the Budget & Expenses module.
- Habit streaks must be calculated from actual completion records.
- Refreshing the page must not erase or reset saved information.

## 7. Vision Board page

This page is specifically for uploading a vision-board image that I create externally, for example using Canva or another design tool.

### Required functionality
- A clearly visible **Upload Vision Board** button.
- Allow image formats: PNG, JPG, JPEG, and WEBP.
- Open a file picker when the user clicks Upload.
- Show a preview before saving.
- Allow the user to upload/save the selected image.
- Allow replacing the currently saved image.
- Allow deleting the currently saved image.
- Display the uploaded image in a large, attractive canvas area.
- Use responsive sizing and `object-fit: contain` so the full vision board remains visible without cropping important content.
- Provide a clear empty state when no vision board has been uploaded.
- Include a small instruction that the user can create the board externally and upload it here.

### Backend and storage
- Implement a real backend upload flow using Multer or a suitable upload middleware.
- Validate file type and file size on the server.
- Use a reasonable maximum upload size, for example 10 MB.
- Store the actual file in a local upload directory during development, or use Cloudinary if configured.
- Store the image URL/path and file metadata in MongoDB, not the full raw image in a normal document field.
- Ensure the image belongs to the authenticated user.
- Replacing a board should update the active board rather than creating multiple active boards.
- Delete the previous stored file when it is safely replaced or deleted.
- Keep upload storage configurable so it can be moved to cloud object storage later.

## 8. To-Do page

The To-Do page must contain three main sections: **Notepad, Task Checklist, and Water Intake Tracker**.

### A. Notepad
Create a simple personal notes area.

Features:
- Create a note.
- Note title field.
- Large text area for note content.
- Save a note.
- Edit an existing note.
- Delete a note.
- Display saved notes in an organised list or card layout.
- Show a useful empty state when no notes exist.
- Ensure notes are private to the logged-in user.
- Persist notes in MongoDB.
- If autosave is implemented, make it reliable and show a clear saving/saved state. Otherwise use an explicit Save button.

### B. Task checklist
Create a functional task manager.

When adding a task, support:
- Task title (required).
- Optional description.
- Due date.
- Priority (for example High, Medium, Low).
- Optional category.

Task list requirements:
- Display every task with a **square tick checkbox**.
- Clicking the square checkbox marks the task as completed.
- Clicking it again reopens the task.
- Allow editing tasks.
- Allow deleting tasks.
- Display completion status clearly.
- Show total tasks and completed tasks.
- Show a progress bar or percentage.
- Provide filters:
  - All
  - Today
  - Upcoming
  - Completed
- Include an Add Task button.
- Keep the interface clean and easy to use.

Data requirements:
- Store tasks in MongoDB.
- Changes must persist after refresh.
- The Dashboard and To-Do page must use the same task records.
- When a task is completed on either page, the status must update everywhere.

### C. Water intake tracker
Include a water intake tracker within the To-Do page.

Features:
- Allow the user to set a daily water intake goal.
- Use 8 glasses as an editable default goal, not a fixed requirement.
- Show today's intake count.
- Include a clear **+1 Glass** button.
- Allow the user to undo/remove an incorrect entry.
- Show progress toward the daily goal with a visual indicator.
- Display a message when the daily goal is reached.
- Track intake by date.
- Start a new daily count for a new date without deleting historical records.
- Persist daily records in MongoDB.
- The daily goal should be editable in Settings or the tracker.

## 9. Habit Tracker page

Create a dedicated Habit Tracker page.

### Habit management
Allow the user to:
- Create a custom habit.
- Edit a habit.
- Archive a habit.
- Delete a habit.
- View active habits separately from archived habits.

Each habit should support:
- Habit name.
- Optional description.
- Category.
- Target frequency (daily or selected days per week).
- Optional reminder time.

### Habit completion
- Provide a simple daily completion checkbox or button for every habit.
- Save each completion with its date.
- Prevent duplicate completion records for the same habit and date.
- Allow the user to undo a completion if it was marked accidentally.
- Show weekly completion history.
- Show a simple monthly consistency/history view.
- Calculate current streak from consecutive completion dates.
- Calculate completion percentage using actual records.
- Do not hardcode sample habits or streaks as the user's own data.

### Habit dashboard integration
- Use the same habit data on the Dashboard and Habit Tracker page.
- Update progress and streaks whenever a habit is completed or reopened.
- Persist all habit and completion data in MongoDB.

## 10. Budget & Expenses page — one combined module

Create a single navigation module named **Budget & Expenses**. Budget planning and expense tracking must be available within this one page/module.

### A. Monthly budget
Features:
- Allow the user to set a monthly budget amount.
- Allow the user to edit/update the budget.
- Support selecting a month and year.
- Preserve each month's budget separately.
- Show:
  - Total monthly budget.
  - Total amount spent.
  - Remaining balance.
- Show budget usage as a progress bar or simple chart.
- Handle the case where expenses exceed the budget clearly.
- Format amounts in Indian Rupees (₹) by default.

### B. Expense tracking
Allow the user to add an expense with:
- Expense title or description.
- Amount.
- Date.
- Category.
- Optional notes.

Provide editable categories such as:
- Food
- Travel
- Shopping
- Education
- Bills
- Health
- Entertainment
- Other

Features:
- Add an expense.
- Edit an expense.
- Delete an expense.
- Display expenses in an organised list/table.
- Filter expenses by month.
- Filter expenses by category.
- Show monthly expense total.
- Show category-wise expense totals.
- Show remaining budget.
- Include a simple chart for category-wise or monthly spending when enough data exists.
- Show a helpful empty state when there are no expenses.
- Validate that amount is a positive number and date is valid.
- Persist all expenses and budgets in MongoDB.

### Dashboard integration
- The Dashboard's This Month's Spend card must use the exact same expense records and calculation as this module.
- Budget remaining on the Dashboard must match the selected current month's budget calculation.
- Do not show fabricated financial figures.

## 11. Settings page

Create a functional Settings page with:
- Edit display name/profile name.
- View email address.
- Change daily water intake goal.
- Set preferred currency, with INR (₹) as the default.
- Logout.
- Save changes with clear success/error feedback.

Do not add settings that do not work. Keep this page simple and consistent with the rest of the website.

## 12. Help page

Create a simple Help/About page:
- Briefly explain what Elevate'27 is for.
- Explain the purpose of each module.
- Provide simple guidance for uploading a vision board, adding tasks, tracking habits, and recording expenses.
- Keep the content concise and visually consistent.

## 13. Database models and relationships

Use MongoDB and Mongoose. All personal records must be associated with the authenticated user's ID.

Create models similar to the following. Adapt field names and relationships as needed, but preserve the required functionality.

### User
- name
- email (unique, indexed)
- passwordHash
- preferences (currency, dailyWaterGoal, and other relevant settings)
- createdAt
- updatedAt

### VisionBoard
- userId
- imageUrl or filePath
- originalFileName
- mimeType
- fileSize
- uploadedAt

Enforce one active vision board per user, unless a version-history feature is intentionally implemented.

### Task
- userId
- title
- description
- dueDate
- priority
- category
- isCompleted
- completedAt
- createdAt
- updatedAt

### Note
- userId
- title
- content
- createdAt
- updatedAt

### Habit
- userId
- name
- description
- category
- targetFrequency
- reminderTime
- isArchived
- createdAt
- updatedAt

### HabitCompletion
- userId
- habitId
- date
- completedAt

Add a unique constraint/index to prevent duplicate completion entries for the same habit and date.

### WaterIntake
- userId
- date
- glasses
- dailyGoal
- updatedAt

Keep historical daily records.

### MonthlyBudget
- userId
- month
- year
- amount
- currency
- updatedAt

Ensure one budget record per user per month/year.

### Expense
- userId
- title
- amount
- category
- date
- notes
- createdAt
- updatedAt

Add appropriate indexes for common user/date/month queries.

## 14. Backend API endpoints

Build REST endpoints with consistent JSON response structures, validation, and appropriate HTTP status codes.

Suggested endpoints:

### Authentication
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Profile and settings
- `GET /api/profile`
- `PUT /api/profile`

### Dashboard
- `GET /api/dashboard/summary`

### Tasks
- `GET /api/tasks`
- `POST /api/tasks`
- `GET /api/tasks/:id`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`

### Notes
- `GET /api/notes`
- `POST /api/notes`
- `GET /api/notes/:id`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`

### Vision Board
- `GET /api/vision-board`
- `POST /api/vision-board` (image upload)
- `PUT /api/vision-board` (replace image, if using this route design)
- `DELETE /api/vision-board`

### Habits
- `GET /api/habits`
- `POST /api/habits`
- `GET /api/habits/:id`
- `PUT /api/habits/:id`
- `DELETE /api/habits/:id`
- `POST /api/habits/:id/completions`
- `GET /api/habits/:id/completions`
- Add an endpoint or query support for weekly/monthly habit summaries as needed.

### Water intake
- `GET /api/water-intake`
- `POST /api/water-intake`
- `PUT /api/water-intake`
- Support date-specific records and safe increment/decrement behaviour.

### Budgets
- `GET /api/budgets`
- `POST /api/budgets`
- `PUT /api/budgets/:id`

### Expenses
- `GET /api/expenses`
- `POST /api/expenses`
- `GET /api/expenses/:id`
- `PUT /api/expenses/:id`
- `DELETE /api/expenses/:id`

All protected routes must:
- Verify the authenticated user.
- Scope database reads, updates, and deletes by the authenticated user's ID.
- Validate IDs and input data.
- Never trust a userId supplied by the frontend as proof of ownership.

## 15. Backend architecture and code quality

Use a maintainable backend structure with separation of concerns:
- Models for database schemas.
- Routes for endpoint definitions.
- Controllers for request/response handling.
- Services for reusable business logic and calculations.
- Middleware for authentication, validation, and error handling.
- Config for database connection and environment setup.
- Utilities for common helpers.

Do not put the entire backend in one large file.

Implement:
- MongoDB connection handling.
- Centralised error handling.
- Authentication middleware.
- Request validation.
- Safe file upload handling.
- Consistent response format.
- Appropriate status codes.
- Useful server-side logging without exposing secrets.
- Correct CORS/cookie configuration for local development.

## 16. Suggested project structure

Adapt this structure to the existing repository if necessary:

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
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── routes/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       │   ├── Login/
│       │   ├── Register/
│       │   ├── Dashboard/
│       │   ├── VisionBoard/
│       │   ├── Todo/
│       │   ├── HabitTracker/
│       │   ├── BudgetExpenses/
│       │   ├── Settings/
│       │   └── Help/
│       ├── services/
│       ├── context/
│       ├── hooks/
│       ├── utils/
│       └── styles/
└── server/
    ├── package.json
    ├── src/
    │   ├── server.js
    │   ├── app.js
    │   ├── config/
    │   ├── models/
    │   ├── routes/
    │   ├── controllers/
    │   ├── services/
    │   ├── middleware/
    │   └── utils/
    └── uploads/
```

The uploads directory should be created as needed and excluded from Git.

## 17. Environment variables and local setup

Create a root `.env.example` or a server-specific `.env.example` with placeholders for required configuration.

Example server environment:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/elevate27
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

If using MongoDB Atlas, document how to replace the local MongoDB URI with the user's Atlas connection string.

Requirements:
- Keep actual secrets in a local `.env` file.
- Never commit `.env` files.
- Never put MongoDB credentials or JWT secrets in frontend environment variables.
- Include `.env.example` with placeholder values only.
- Configure `.gitignore` to exclude at least:

```gitignore
node_modules/
.env
.env.*
!.env.example
dist/
client/dist/
server/uploads/
.DS_Store
```

## 18. Root npm scripts

Configure the root `package.json` so the entire app can be started with:

```bash
npm install
npm run dev
```

Use `concurrently` or an equivalent tool to run both client and server development processes.

A possible root script is:

```json
{
  "scripts": {
    "dev": "concurrently \"npm run dev --prefix server\" \"npm run dev --prefix client\""
  }
}
```

Also configure:
- A frontend Vite development script.
- A backend development script using nodemon or an equivalent.
- A Vite proxy for `/api` requests to the Express server.
- Clear setup instructions in README.

Do not claim `npm run dev` works until you have actually tested it.

## 19. Functional integration requirements

These connections are essential:

- Logging in must lead to Dashboard.
- Logging out must lead to Login.
- Refreshing a protected page must preserve a valid session.
- Dashboard tasks and To-Do tasks must use the same database records.
- Completing a task in one place must update all places where it appears.
- Dashboard spending must match the Budget & Expenses module.
- Dashboard habit progress and streaks must match the Habit Tracker.
- Water intake progress must match the saved daily water record.
- Uploaded vision-board image must appear on both the Vision Board page and Dashboard preview.
- User profile/settings changes must be reflected across the application.
- All data must persist after browser refresh and re-login.
- All user records must be private to their owner.

## 20. Responsive design and usability

Test and refine:
- Desktop sidebar and dashboard layout.
- Tablet layout.
- Mobile navigation.
- Dashboard cards stacking correctly on smaller screens.
- Vision board image fitting within the viewport.
- Task lists and expense tables remaining usable on mobile.
- Forms and modals fitting smaller screens.
- Buttons and controls having clear hover, focus, disabled, loading, and success states.

Include:
- Loading states.
- Empty states.
- Validation messages.
- API/network error messages.
- Success feedback after create/update/delete actions.
- Confirmation before destructive actions such as deleting the vision board or an expense, where appropriate.

## 21. Testing and verification

After implementation, run the application and verify the following flows:

1. Register a new user.
2. Confirm password is hashed in the database.
3. Log in with correct credentials.
4. Confirm incorrect credentials show a useful error.
5. Confirm login redirects to Dashboard.
6. Refresh and confirm the session remains valid.
7. Confirm unauthenticated access to protected pages redirects to Login.
8. Create a task and see it on the Dashboard and To-Do page.
9. Complete and reopen a task from both pages.
10. Create, edit, and delete a note.
11. Add water intake, undo an entry, and verify the daily total.
12. Change the daily water goal and verify progress recalculates.
13. Create a habit and record a completion.
14. Verify weekly history, completion percentage, and streak calculation.
15. Upload a vision-board image and verify its preview.
16. Replace and delete the vision-board image.
17. Set a monthly budget.
18. Add, edit, filter, and delete expenses.
19. Verify monthly spending, category totals, and remaining budget.
20. Verify Dashboard figures match the underlying module data.
21. Log out and verify protected pages are no longer accessible.
22. Confirm data persists after refresh and a new login.
23. Confirm one user's data cannot be accessed by another user.
24. Test the layout on desktop and mobile widths.
25. Confirm `npm run dev` starts both frontend and backend from the repository root.

Fix errors discovered during testing. Do not simply list tests as completed if they were not run.

## 22. Documentation file — required

Create and maintain a root-level Markdown file named:

**`PROJECT_DOCUMENTATION.md`**

This file must document the actual implementation, not merely repeat the plan. Include:

1. Project title and overview — Elevate'27.
2. Project goals and all modules.
3. Design references and exact colour palette.
4. Technology stack and why each technology is used.
5. Final folder structure.
6. Frontend pages, components, routing, and state/data flow.
7. Backend architecture and middleware.
8. MongoDB connection and all schemas/models.
9. API endpoints, methods, purpose, and authentication requirements.
10. Registration/login/logout and session/authentication flow.
11. Vision-board image upload/storage/replacement/deletion flow.
12. Dashboard calculations and how they relate to the other modules.
13. Task, note, habit, water, budget, and expense data flows.
14. Environment variables and configuration.
15. Installation and setup instructions.
16. Exact commands to run the frontend, backend, and complete application.
17. Testing performed and results.
18. Known limitations, unfinished work, and future improvements.

Also create/update a concise root-level `README.md` containing the project overview, prerequisites, setup, environment configuration, and quick-start commands.

Keep the documentation accurate as implementation changes. Do not claim features are complete if they are not.

## 23. Implementation order

Build in these stages. At the end of each stage, run the relevant checks and fix errors before moving on.

Stage 1: Inspect the existing repository and report its current structure.

Stage 2: Set up or adapt React/Vite, Express, root scripts, MongoDB configuration, and documentation files.

Stage 3: Implement the Elevate'27 design system, palette, responsive sidebar, app layout, and routing.

Stage 4: Implement registration, login, logout, session persistence, protected routes, and backend authentication.

Stage 5: Implement database models, API architecture, validation, and error handling.

Stage 6: Implement the To-Do module: notes, task checklist, and water intake.

Stage 7: Implement the Habit Tracker with completion history and streak calculations.

Stage 8: Implement the Vision Board upload, preview, replace, and delete workflow.

Stage 9: Implement the combined Budget & Expenses module.

Stage 10: Integrate the Dashboard with real data from every module.

Stage 11: Implement Settings and Help.

Stage 12: Test all user flows, responsive behaviour, security boundaries, and root `npm run dev`. Fix issues and update documentation.

## 24. Final delivery requirements

The final result must be a working full-stack website named **Elevate'27**.

Before finishing:
- Verify the existing GitHub repository is still intact.
- Confirm the final project structure.
- Confirm frontend and backend both run.
- Confirm MongoDB is actually connected, or clearly state what configuration is still required.
- Confirm the authentication flow works.
- Confirm all modules save and retrieve real data.
- Confirm the dashboard reflects real data.
- Confirm vision-board upload works.
- Confirm `npm run dev` works from the repository root.
- Ensure `PROJECT_DOCUMENTATION.md` and `README.md` are present and accurate.

At the end, give me:
1. A summary of what you implemented.
2. The final folder structure.
3. The environment variables I need to configure.
4. Any MongoDB setup I need to complete.
5. The exact command to start the app.
6. The local frontend URL and backend URL.
7. Any features that remain incomplete.
8. The tests you actually ran and their results.

**Do not use fake backend responses or pretend that database connectivity, authentication, or uploads work when they have not been configured and tested. Build the real functionality, explain any external setup I must do, and guide me step by step when user action is required.**
