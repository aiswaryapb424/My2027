import { useCallback, useEffect, useState } from 'react';
import {
  Wallet,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
  PieChart as PieChartIcon,
  Receipt,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmModal } from '../../components/ConfirmModal';
import {
  formatCurrency,
  formatDateDisplay,
  getTodayInputDate,
  MONTH_NAMES,
  toInputDate,
} from '../../utils/formatters';

const DEFAULT_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Bills',
  'Health',
  'Entertainment',
  'Other',
];

const CHART_COLORS = [
  '#531B24',
  '#6A2931',
  '#8B434B',
  '#A5676C',
  '#B69882',
  '#C6B7A2',
  '#7D5A50',
  '#4A252B',
];

const emptyExpenseForm = () => ({
  title: '',
  amount: '',
  category: 'Food',
  date: getTodayInputDate(),
  notes: '',
});

export const BudgetExpensesPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState([]);
  const [currency, setCurrency] = useState(user?.preferences?.currency || 'INR');

  // Monthly budget form
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  // Expense form
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm());
  const [savingExpense, setSavingExpense] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        month: String(month),
        year: String(year),
      });
      if (categoryFilter !== 'All') {
        params.append('category', categoryFilter);
      }
      const { data } = await api.get(`/expenses?${params.toString()}`);
      setSummary(data.data.summary);
      setExpenses(data.data.expenses || []);
      setCategoryTotals(data.data.categoryTotals || []);
      setCurrency(data.data.currency || user?.preferences?.currency || 'INR');
      setBudgetInput(
        data.data.summary?.budgetAmount !== null && data.data.summary?.budgetAmount !== undefined
          ? String(data.data.summary.budgetAmount)
          : ''
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load budget and expenses.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [month, year, categoryFilter, showToast, user?.preferences?.currency]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const amount = Number(budgetInput);
    if (budgetInput === '' || Number.isNaN(amount) || amount < 0) {
      showToast('Please enter a valid non-negative budget amount.', 'error');
      return;
    }
    setSavingBudget(true);
    try {
      await api.post('/budgets', { month, year, amount, currency });
      setEditingBudget(false);
      showToast(`Budget for ${MONTH_NAMES[month - 1]} ${year} saved.`);
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save monthly budget.'), 'error');
    } finally {
      setSavingBudget(false);
    }
  };

  const openAddExpense = () => {
    setEditingExpenseId(null);
    const defaultDate =
      month === now.getMonth() + 1 && year === now.getFullYear()
        ? getTodayInputDate()
        : `${year}-${String(month).padStart(2, '0')}-01`;
    setExpenseForm({ ...emptyExpenseForm(), date: defaultDate });
    setShowExpenseForm(true);
  };

  const openEditExpense = (expense) => {
    setEditingExpenseId(expense._id);
    setExpenseForm({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category,
      date: toInputDate(expense.date),
      notes: expense.notes || '',
    });
    setShowExpenseForm(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.title.trim()) {
      showToast('Please enter an expense title.', 'error');
      return;
    }
    const amt = Number(expenseForm.amount);
    if (Number.isNaN(amt) || amt <= 0) {
      showToast('Expense amount must be a positive number.', 'error');
      return;
    }
    if (!expenseForm.date) {
      showToast('Please select a valid date.', 'error');
      return;
    }

    setSavingExpense(true);
    try {
      const payload = {
        title: expenseForm.title.trim(),
        amount: amt,
        category: expenseForm.category,
        date: expenseForm.date,
        notes: expenseForm.notes.trim(),
      };
      if (editingExpenseId) {
        await api.put(`/expenses/${editingExpenseId}`, payload);
        showToast('Expense updated.');
      } else {
        await api.post('/expenses', payload);
        showToast('Expense added.');
      }
      setShowExpenseForm(false);
      setEditingExpenseId(null);
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save expense.'), 'error');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/expenses/${deleteTarget._id}`);
      setDeleteTarget(null);
      showToast('Expense deleted.');
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete expense.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];
  const usagePercent = summary?.usagePercent ?? 0;
  const clampedUsage = Math.min(100, Math.max(0, usagePercent));

  return (
    <div className="space-y-7">
      {/* Header + Month/Year Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#6A2931] font-medium">
            Personal Finance
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24] mt-1">
            Budget &amp; Expenses
          </h1>
          <p className="text-sm text-[#6E585B] mt-1">
            Plan your monthly budget and track spending mindfully in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm font-medium text-[#531B24]"
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Select year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm font-medium text-[#531B24]"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openAddExpense}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Monthly Budget Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Monthly Budget */}
        <div className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#6E585B]">
              Monthly Budget
            </span>
            <button
              type="button"
              onClick={() => setEditingBudget((prev) => !prev)}
              className="text-xs font-medium text-[#6A2931] hover:text-[#531B24] underline underline-offset-2 cursor-pointer"
            >
              {summary?.budgetAmount !== null && summary?.budgetAmount !== undefined
                ? 'Edit'
                : 'Set Budget'}
            </button>
          </div>

          {editingBudget ? (
            <form onSubmit={handleSaveBudget} className="mt-3 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="Enter amount"
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
              <button
                type="submit"
                disabled={savingBudget}
                className="px-3 py-1.5 rounded-xl bg-[#531B24] text-[#F3ECE2] text-xs font-medium hover:bg-[#6A2931] cursor-pointer"
              >
                {savingBudget ? '...' : 'Save'}
              </button>
            </form>
          ) : (
            <p className="font-display text-3xl font-semibold text-[#531B24] mt-2">
              {summary?.budgetAmount !== null && summary?.budgetAmount !== undefined
                ? formatCurrency(summary.budgetAmount, currency)
                : 'Not set'}
            </p>
          )}
          <p className="text-xs text-[#6E585B] mt-1">
            {MONTH_NAMES[month - 1]} {year}
          </p>
        </div>

        {/* Total Spent */}
        <div className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5">
          <span className="text-xs uppercase tracking-wider text-[#6E585B]">Total Spent</span>
          <p className="font-display text-3xl font-semibold text-[#531B24] mt-2">
            {formatCurrency(summary?.totalSpent || 0, currency)}
          </p>
          <p className="text-xs text-[#6E585B] mt-1">
            {summary?.expenseCount || 0}{' '}
            {summary?.expenseCount === 1 ? 'expense' : 'expenses'} recorded
          </p>
        </div>

        {/* Remaining Balance */}
        <div
          className={`rounded-2xl p-5 border ${
            summary?.isOverBudget
              ? 'bg-[#531B24] text-[#F3ECE2] border-[#531B24]'
              : 'bg-[#FAF6F0] border-[#C6B7A2]/60 text-[#2D1418]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs uppercase tracking-wider ${
                summary?.isOverBudget ? 'text-[#E7D8C3]' : 'text-[#6E585B]'
              }`}
            >
              {summary?.isOverBudget ? 'Over Budget' : 'Remaining Balance'}
            </span>
            {summary?.isOverBudget && <AlertTriangle className="w-4 h-4 text-[#E7D8C3]" />}
          </div>
          <p
            className={`font-display text-3xl font-semibold mt-2 ${
              summary?.isOverBudget ? 'text-[#F3ECE2]' : 'text-[#531B24]'
            }`}
          >
            {summary?.remainingBudget !== null && summary?.remainingBudget !== undefined
              ? formatCurrency(Math.abs(summary.remainingBudget), currency)
              : '—'}
          </p>
          <p
            className={`text-xs mt-1 ${
              summary?.isOverBudget ? 'text-[#E7D8C3]/90' : 'text-[#6E585B]'
            }`}
          >
            {summary?.budgetAmount === null || summary?.budgetAmount === undefined
              ? 'Set a monthly budget to see remaining balance'
              : summary.isOverBudget
                ? `Exceeded budget by ${formatCurrency(Math.abs(summary.remainingBudget), currency)}`
                : `${usagePercent}% of monthly budget used`}
          </p>
        </div>
      </div>

      {/* Budget Usage Progress Bar */}
      {summary?.budgetAmount > 0 && (
        <div className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-[#531B24]">
              Monthly Budget Usage ({MONTH_NAMES[month - 1]} {year})
            </span>
            <span
              className={`font-semibold ${
                summary.isOverBudget ? 'text-[#531B24]' : 'text-[#6E585B]'
              }`}
            >
              {usagePercent}%
            </span>
          </div>
          <div className="h-3 rounded-full bg-[#E7D8C3] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                summary.isOverBudget ? 'bg-[#531B24]' : 'bg-[#6A2931]'
              }`}
              style={{ width: `${clampedUsage}%` }}
            />
          </div>
        </div>
      )}

      {/* Add / Edit Expense Form */}
      {showExpenseForm && (
        <form
          onSubmit={handleSaveExpense}
          className="bg-[#FAF6F0] border border-[#C6B7A2] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#531B24]">
              {editingExpenseId ? 'Edit Expense' : 'Record an Expense'}
            </h2>
            <button
              type="button"
              onClick={() => setShowExpenseForm(false)}
              className="text-[#6E585B] hover:text-[#531B24] p-1"
              aria-label="Close expense form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Expense Title *
              </label>
              <input
                type="text"
                required
                value={expenseForm.title}
                onChange={(e) => setExpenseForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Grocery run, Metro card, Books"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Amount ({currency}) *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">Date *</label>
              <input
                type="date"
                required
                value={expenseForm.date}
                onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Category *
              </label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              >
                {DEFAULT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Notes (optional)
              </label>
              <input
                type="text"
                value={expenseForm.notes}
                onChange={(e) => setExpenseForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Optional details or payment method"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowExpenseForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-[#C6B7A2] text-[#531B24] hover:bg-[#E7D8C3]/50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingExpense}
              className="px-5 py-2 rounded-xl text-xs font-medium bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] disabled:opacity-60 cursor-pointer"
            >
              {savingExpense ? 'Saving...' : editingExpenseId ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      )}

      {/* Main Content Grid: Expenses Table (left) + Category Breakdown & Chart (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Expenses List */}
        <section className="xl:col-span-7 bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                  Expenses
                </h2>
                <p className="text-xs text-[#6E585B]">
                  {MONTH_NAMES[month - 1]} {year}
                </p>
              </div>
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-xs font-medium text-[#531B24]"
            >
              <option value="All">All Categories</option>
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading expenses..." />
          ) : expenses.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No expenses recorded"
              description={`No expenses found for ${MONTH_NAMES[month - 1]} ${year}${
                categoryFilter !== 'All' ? ` in ${categoryFilter}` : ''
              }.`}
              action={
                <button
                  type="button"
                  onClick={openAddExpense}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#531B24] text-[#F3ECE2] text-xs font-medium hover:bg-[#6A2931] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense</span>
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C6B7A2]/60 text-[11px] uppercase tracking-wider text-[#6E585B]">
                    <th className="py-2.5 pr-3 font-medium">Expense</th>
                    <th className="py-2.5 px-3 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C6B7A2]/35 text-sm">
                  {expenses.map((exp) => (
                    <tr key={exp._id} className="hover:bg-[#F3ECE2]/60 transition-colors">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-[#2D1418]">{exp.title}</p>
                        {exp.notes && (
                          <p className="text-xs text-[#6E585B] mt-0.5">{exp.notes}</p>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#E7D8C3] text-[#531B24] font-medium">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#6E585B] whitespace-nowrap">
                        {formatDateDisplay(exp.date)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#531B24] whitespace-nowrap">
                        {formatCurrency(exp.amount, currency)}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditExpense(exp)}
                          className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60"
                          aria-label={`Edit ${exp.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(exp)}
                          className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60"
                          aria-label={`Delete ${exp.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Category Breakdown & Chart */}
        <section className="xl:col-span-5 bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
              <PieChartIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                Spending by Category
              </h2>
              <p className="text-xs text-[#6E585B]">
                Breakdown for {MONTH_NAMES[month - 1]} {year}
              </p>
            </div>
          </div>

          {categoryTotals.length === 0 ? (
            <EmptyState
              icon={PieChartIcon}
              title="No category data yet"
              description="Add expenses for this month to see category-wise totals and spending distribution."
            />
          ) : (
            <div className="space-y-6 flex-1">
              {/* Bar Chart */}
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryTotals}
                    margin={{ top: 8, right: 8, left: -12, bottom: 4 }}
                  >
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 11, fill: '#6E585B' }}
                      axisLine={{ stroke: '#C6B7A2' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#6E585B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => formatCurrency(val, currency)}
                      contentStyle={{
                        backgroundColor: '#FAF6F0',
                        borderColor: '#C6B7A2',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                      {categoryTotals.map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Category List */}
              <div className="space-y-3">
                {categoryTotals.map((item, idx) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#2D1418] flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        {item.category}
                      </span>
                      <span className="text-[#531B24] font-semibold">
                        {formatCurrency(item.total, currency)}{' '}
                        <span className="text-[#6E585B] font-normal">({item.percent}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E7D8C3] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.percent}%`,
                          backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Expense"
        message={`Are you sure you want to delete "${deleteTarget?.title}" (${formatCurrency(
          deleteTarget?.amount || 0,
          currency
        )})?`}
        confirmLabel="Delete Expense"
        loading={deleting}
        onConfirm={handleDeleteExpense}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
