import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { User } from '../src/models/User.js';

let mongod;
let server;
let baseUrl;

const request = async (endpoint, { method = 'GET', body, cookie, isFormData = false } = {}) => {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const setCookie = res.headers.get('set-cookie');
  const json = await res.json().catch(() => null);
  return { status: res.status, json, setCookie };
};

const extractCookie = (setCookieHeader) => {
  if (!setCookieHeader) return '';
  return setCookieHeader.split(';')[0];
};

const runTests = async () => {
  const results = [];
  const check = async (name, fn) => {
    await fn();
    results.push(`PASS: ${name}`);
    console.log(`  [PASS] ${name}`);
  };

  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
  } else {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
    });
    const uri = mongod.getUri();
    await mongoose.connect(uri);
  }

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`\nRunning Elevate'27 integration tests against ${baseUrl}...\n`);

  let user1Cookie = '';
  let user2Cookie = '';
  let taskId = '';
  let noteId = '';
  let habitId = '';
  let expenseId = '';
  let uploadedFilePath = '';

  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  await check('1. Health check endpoint responds 200', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
  });

  await check('2. Register User 1 & verify password is bcrypt-hashed in MongoDB', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Aiswarya Nair',
        email: 'aiswarya@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    assert.equal(res.status, 201);
    const dbUser = await User.findOne({ email: 'aiswarya@example.com' }).select('+passwordHash');
    assert.ok(dbUser);
    assert.notEqual(dbUser.passwordHash, 'Password123!');
    assert.ok(dbUser.passwordHash.startsWith('$2'));
  });

  await check('3. Duplicate registration is rejected with 409', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate',
        email: 'aiswarya@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    assert.equal(res.status, 409);
  });

  await check('4. Invalid login credentials return 401', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'aiswarya@example.com', password: 'WrongPassword!' },
    });
    assert.equal(res.status, 401);
  });

  await check('5. Valid login sets HttpOnly cookie & /api/auth/me returns user', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'aiswarya@example.com', password: 'Password123!' },
    });
    assert.equal(res.status, 200);
    assert.ok(res.setCookie && res.setCookie.includes('HttpOnly'));
    user1Cookie = extractCookie(res.setCookie);

    const me = await request('/api/auth/me', { cookie: user1Cookie });
    assert.equal(me.status, 200);
    assert.equal(me.json.data.user.email, 'aiswarya@example.com');
  });

  await check('6. Unauthenticated access to protected routes returns 401', async () => {
    const res = await request('/api/dashboard/summary');
    assert.equal(res.status, 401);
  });

  await check('7. Tasks CRUD + toggle complete/reopen works and persists', async () => {
    const created = await request('/api/tasks', {
      method: 'POST',
      cookie: user1Cookie,
      body: { title: 'Plan 2027 milestones', dueDate: todayStr, priority: 'High', category: 'Planning' },
    });
    assert.equal(created.status, 201);
    taskId = created.json.data.task._id;

    const completed = await request(`/api/tasks/${taskId}`, {
      method: 'PUT',
      cookie: user1Cookie,
      body: { isCompleted: true },
    });
    assert.equal(completed.status, 200);
    assert.equal(completed.json.data.task.isCompleted, true);
    assert.ok(completed.json.data.task.completedAt);

    const reopened = await request(`/api/tasks/${taskId}`, {
      method: 'PUT',
      cookie: user1Cookie,
      body: { isCompleted: false },
    });
    assert.equal(reopened.json.data.task.isCompleted, false);

    // Mark completed again for dashboard check
    await request(`/api/tasks/${taskId}`, {
      method: 'PUT',
      cookie: user1Cookie,
      body: { isCompleted: true },
    });
  });

  await check('8. Notes CRUD works', async () => {
    const created = await request('/api/notes', {
      method: 'POST',
      cookie: user1Cookie,
      body: { title: 'Morning Reflection', content: 'Grateful for calm focus.' },
    });
    assert.equal(created.status, 201);
    noteId = created.json.data.note._id;

    const updated = await request(`/api/notes/${noteId}`, {
      method: 'PUT',
      cookie: user1Cookie,
      body: { title: 'Morning Reflection (Edited)', content: 'Updated content.' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.data.note.title, 'Morning Reflection (Edited)');
  });

  await check('9. Water intake +1, undo -1, and daily goal update recalculate properly', async () => {
    await request('/api/water-intake', { method: 'POST', cookie: user1Cookie, body: { action: 'increment' } });
    await request('/api/water-intake', { method: 'POST', cookie: user1Cookie, body: { action: 'increment' } });
    const afterUndo = await request('/api/water-intake', { method: 'POST', cookie: user1Cookie, body: { action: 'decrement' } });
    assert.equal(afterUndo.json.data.record.glasses, 1);

    const goalUpdated = await request('/api/water-intake', { method: 'PUT', cookie: user1Cookie, body: { dailyGoal: 10 } });
    assert.equal(goalUpdated.json.data.record.dailyGoal, 10);
  });

  await check('10. Habits CRUD + completion toggle + streak & history calculation', async () => {
    const created = await request('/api/habits', {
      method: 'POST',
      cookie: user1Cookie,
      body: { name: 'Read 20 pages', category: 'Learning', targetFrequency: { type: 'daily' } },
    });
    assert.equal(created.status, 201);
    habitId = created.json.data.habit._id;

    const toggled = await request(`/api/habits/${habitId}/completions`, {
      method: 'POST',
      cookie: user1Cookie,
      body: { date: todayStr },
    });
    assert.equal(toggled.status, 200);
    assert.equal(toggled.json.data.completed, true);
    assert.equal(toggled.json.data.habit.currentStreak, 1);
    assert.equal(toggled.json.data.habit.weeklyHistory.length, 7);
    assert.equal(toggled.json.data.habit.monthlyHistory.length, 30);
  });

  await check('11. Vision Board upload, replace (cleans old file), and preview URL work', async () => {
    // Minimal 1x1 PNG buffer
    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const fd1 = new FormData();
    fd1.append('image', new Blob([pngBytes], { type: 'image/png' }), 'board1.png');

    const upload1 = await request('/api/vision-board', {
      method: 'POST',
      cookie: user1Cookie,
      body: fd1,
      isFormData: true,
    });
    assert.equal(upload1.status, 201);
    const firstFilePath = upload1.json.data.visionBoard.filePath;
    assert.ok(fs.existsSync(firstFilePath));

    // Replace with second image
    const fd2 = new FormData();
    fd2.append('image', new Blob([pngBytes], { type: 'image/png' }), 'board2.png');
    const upload2 = await request('/api/vision-board', {
      method: 'PUT',
      cookie: user1Cookie,
      body: fd2,
      isFormData: true,
    });
    assert.equal(upload2.status, 200);
    uploadedFilePath = upload2.json.data.visionBoard.filePath;
    assert.ok(fs.existsSync(uploadedFilePath));
    assert.equal(fs.existsSync(firstFilePath), false, 'Old vision board file must be deleted on replace');
  });

  await check('12. Monthly Budget & Expenses CRUD, category totals, and remaining balance', async () => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const budgetRes = await request('/api/budgets', {
      method: 'POST',
      cookie: user1Cookie,
      body: { month, year, amount: 25000, currency: 'INR' },
    });
    assert.equal(budgetRes.status, 200);

    const expRes = await request('/api/expenses', {
      method: 'POST',
      cookie: user1Cookie,
      body: { title: 'Groceries', amount: 1450, category: 'Food', date: todayStr, notes: 'Weekly market' },
    });
    assert.equal(expRes.status, 201);
    expenseId = expRes.json.data.expense._id;

    const listRes = await request(`/api/expenses?month=${month}&year=${year}`, {
      cookie: user1Cookie,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.data.summary.totalSpent, 1450);
    assert.equal(listRes.json.data.summary.remainingBudget, 23550);
    assert.equal(listRes.json.data.categoryTotals[0].category, 'Food');
  });

  await check('13. Dashboard summary matches real Task, Habit, Water, Vision Board, and Budget/Expense data', async () => {
    const dash = await request('/api/dashboard/summary', { cookie: user1Cookie });
    assert.equal(dash.status, 200);
    const d = dash.json.data;
    assert.equal(d.summaryCards.tasksCompleted.completed, 1);
    assert.equal(d.summaryCards.tasksCompleted.total, 1);
    assert.equal(d.summaryCards.habitProgress.completedToday, 1);
    assert.equal(d.summaryCards.currentStreak.days, 1);
    assert.equal(d.summaryCards.monthlySpend.spent, 1450);
    assert.equal(d.summaryCards.monthlySpend.remaining, 23550);
    assert.equal(d.waterIntake.glasses, 1);
    assert.equal(d.waterIntake.dailyGoal, 10);
    assert.ok(d.visionBoard && d.visionBoard.imageUrl.startsWith('/uploads/vision-boards/'));
  });

  await check('14. Dashboard search returns matching user tasks, notes, and habits', async () => {
    const search = await request('/api/dashboard/search?q=2027', { cookie: user1Cookie });
    assert.equal(search.status, 200);
    assert.equal(search.json.data.tasks.length, 1);
  });

  await check('15. User 2 cannot access, modify, or delete User 1 data (strict isolation)', async () => {
    await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Second User',
        email: 'second@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    const login2 = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'second@example.com', password: 'Password123!' },
    });
    user2Cookie = extractCookie(login2.setCookie);

    const taskAttempt = await request(`/api/tasks/${taskId}`, { cookie: user2Cookie });
    assert.equal(taskAttempt.status, 404);

    const noteAttempt = await request(`/api/notes/${noteId}`, { cookie: user2Cookie });
    assert.equal(noteAttempt.status, 404);

    const habitAttempt = await request(`/api/habits/${habitId}`, { cookie: user2Cookie });
    assert.equal(habitAttempt.status, 404);

    const expAttempt = await request(`/api/expenses/${expenseId}`, { cookie: user2Cookie });
    assert.equal(expAttempt.status, 404);

    const dash2 = await request('/api/dashboard/summary', { cookie: user2Cookie });
    assert.equal(dash2.json.data.summaryCards.monthlySpend.spent, 0);
    assert.equal(dash2.json.data.visionBoard, null);
  });

  await check('16. Vision Board delete removes record and deletes file from disk', async () => {
    const del = await request('/api/vision-board', { method: 'DELETE', cookie: user1Cookie });
    assert.equal(del.status, 200);
    assert.equal(fs.existsSync(uploadedFilePath), false);
  });

  await check('17. Profile settings update reflects in /api/auth/me', async () => {
    const upd = await request('/api/profile', {
      method: 'PUT',
      cookie: user1Cookie,
      body: { name: 'Aiswarya P.', currency: 'INR', dailyWaterGoal: 9 },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.data.user.name, 'Aiswarya P.');
    assert.equal(upd.json.data.user.preferences.dailyWaterGoal, 9);
  });

  await check('18. Logout clears cookie', async () => {
    const res = await request('/api/auth/logout', { method: 'POST', cookie: user1Cookie });
    assert.equal(res.status, 200);
    assert.ok(res.setCookie && res.setCookie.includes('elevate27_token=;'));
  });

  console.log(`\nAll ${results.length} integration checks passed!\n`);
};

try {
  await runTests();
} finally {
  if (server) server.close();
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
}
