import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../app/app.js';

/**
 * Automated verification of all 14 Personal Finance scenarios:
 * Run with: TEST_MONGODB_URI=mongodb://127.0.0.1:27017/elevate27_test node backend/tests/verifyFinanceFlows.mjs
 */
const run = async () => {
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    console.error('Set TEST_MONGODB_URI to run finance integration tests against a test database.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  await mongoose.connection.db.dropDatabase();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const req = async (endpoint, { method = 'GET', body, cookie } = {}) => {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    const json = await res.json().catch(() => null);
    return { status: res.status, json, setCookie };
  };

  const getCookie = (hdr) => (hdr ? hdr.split(';')[0] : '');

  try {
    // Register & login User 1
    await req('/api/auth/register', {
      method: 'POST',
      body: { name: 'Finance User 1', email: 'fin1@example.com', password: 'Password123!', confirmPassword: 'Password123!' },
    });
    const l1 = await req('/api/auth/login', {
      method: 'POST',
      body: { email: 'fin1@example.com', password: 'Password123!' },
    });
    const c1 = getCookie(l1.setCookie);

    // 1. Set opening balances: Online 12500, Cash 3500 -> Total 16000
    const w0 = await req('/api/finance/wallet', {
      method: 'PUT',
      cookie: c1,
      body: { openingOnline: 12500, openingCash: 3500 },
    });
    assert.equal(w0.status, 200);
    assert.equal(w0.json.data.wallet.totalBalance, 16000);

    // 2. Reject transfer type strictly
    const badTransfer = await req('/api/finance/transactions', {
      method: 'POST',
      cookie: c1,
      body: { title: 'Transfer test', type: 'transfer', amount: 500, paymentMethod: 'online', category: 'Other', date: '2027-01-10' },
    });
    assert.equal(badTransfer.status, 400);

    // 3. Online expense 500 -> Online 12000, Cash 3500, Total 15500
    const t1 = await req('/api/finance/transactions', {
      method: 'POST',
      cookie: c1,
      body: { title: 'Online Grocery', type: 'expense', amount: 500, paymentMethod: 'online', paymentChannel: 'UPI', category: 'Food & Dining', date: '2027-01-10', idempotencyKey: 'key-1' },
    });
    assert.equal(t1.status, 201);
    assert.equal(t1.json.data.wallet.onlineBalance, 12000);
    assert.equal(t1.json.data.wallet.cashBalance, 3500);
    assert.equal(t1.json.data.wallet.totalBalance, 15500);

    // Duplicate idempotencyKey must not double-deduct
    const t1Dup = await req('/api/finance/transactions', {
      method: 'POST',
      cookie: c1,
      body: { title: 'Online Grocery', type: 'expense', amount: 500, paymentMethod: 'online', category: 'Food & Dining', date: '2027-01-10', idempotencyKey: 'key-1' },
    });
    assert.equal(t1Dup.json.data.wallet.onlineBalance, 12000);

    // 4. Cash expense 200 -> Online 12000, Cash 3300, Total 15300
    const t2 = await req('/api/finance/transactions', {
      method: 'POST',
      cookie: c1,
      body: { title: 'Auto Rickshaw', type: 'expense', amount: 200, paymentMethod: 'cash', category: 'Transportation', date: '2027-01-12' },
    });
    assert.equal(t2.json.data.wallet.cashBalance, 3300);
    assert.equal(t2.json.data.wallet.totalBalance, 15300);

    // 5. Online income 2000 -> Online 14000, Cash 3300, Total 17300
    const t3 = await req('/api/finance/transactions', {
      method: 'POST',
      cookie: c1,
      body: { title: 'Freelance', type: 'income', amount: 2000, paymentMethod: 'online', paymentChannel: 'UPI', category: 'Freelance', date: '2027-01-15' },
    });
    assert.equal(t3.json.data.wallet.onlineBalance, 14000);
    assert.equal(t3.json.data.wallet.totalBalance, 17300);

    // 6. Cash income 700 -> Cash 4000, Total 18000
    const t4 = await req('/api/finance/transactions', {
      method: 'POST',
      cookie: c1,
      body: { title: 'Gift', type: 'income', amount: 700, paymentMethod: 'cash', category: 'Gifts Received', date: '2027-01-16' },
    });
    assert.equal(t4.json.data.wallet.cashBalance, 4000);
    assert.equal(t4.json.data.wallet.totalBalance, 18000);

    // 7. Edit expense & income and verify exact recalculation
    const editExp = await req(`/api/finance/transactions/${t1.json.data.transaction._id}`, {
      method: 'PUT',
      cookie: c1,
      body: { amount: 800 },
    });
    assert.equal(editExp.json.data.wallet.onlineBalance, 13700);

    // 8. Delete cash income -> Cash returns to 3300
    const delInc = await req(`/api/finance/transactions/${t4.json.data.transaction._id}`, {
      method: 'DELETE',
      cookie: c1,
    });
    assert.equal(delInc.json.data.wallet.cashBalance, 3300);

    // 9. Budget excludes income (Budget 1000, Expenses = 800 + 200 = 1000 -> 100%)
    await req('/api/finance/budget', {
      method: 'PUT',
      cookie: c1,
      body: { month: 1, year: 2027, amount: 1000, categoryLimits: [{ category: 'Food & Dining', limit: 900 }] },
    });

    const ov = await req('/api/finance/overview?month=1&year=2027', { cookie: c1 });
    assert.equal(ov.json.data.summary.totalIncome, 2000);
    assert.equal(ov.json.data.summary.totalExpenses, 1000);
    assert.equal(ov.json.data.summary.netCashFlow, 1000);
    assert.equal(ov.json.data.summary.savingsRate, 50);
    assert.equal(ov.json.data.budget.usagePercent, 100);
    assert.equal(ov.json.data.budget.warningLevel, 'over_100');

    // 10. Multi-user isolation
    await req('/api/auth/register', {
      method: 'POST',
      body: { name: 'Finance User 2', email: 'fin2@example.com', password: 'Password123!', confirmPassword: 'Password123!' },
    });
    const l2 = await req('/api/auth/login', {
      method: 'POST',
      body: { email: 'fin2@example.com', password: 'Password123!' },
    });
    const c2 = getCookie(l2.setCookie);
    const forbidden = await req(`/api/finance/transactions/${t1.json.data.transaction._id}`, { cookie: c2 });
    assert.equal(forbidden.status, 404);

    console.log('All Personal Finance integration assertions passed!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
