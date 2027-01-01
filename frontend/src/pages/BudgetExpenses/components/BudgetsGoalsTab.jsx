import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  FolderPlus,
  Plus,
  Repeat,
  Save,
  Target,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../../../api/client';
import { useToast } from '../../../store/ToastContext';
import { formatCurrency, formatDateDisplay, getTodayInputDate, MONTH_NAMES } from '../../../utils/formatters';

export const BudgetsGoalsTab = ({
  overview,
  month,
  year,
  currency,
  onReload,
}) => {
  const { showToast } = useToast();
  const { budget, categories, analytics, recurring, goals } = overview;

  // Monthly & Category Budget state
  const [monthlyAmount, setMonthlyAmount] = useState(
    budget.budgetAmount !== null ? String(budget.budgetAmount) : ''
  );
  const [catLimits, setCatLimits] = useState(
    (budget.categoryLimits || []).map((c) => ({ category: c.category, limit: String(c.limit) }))
  );
  const [newLimitCat, setNewLimitCat] = useState(categories.expense?.[0] || 'Food & Dining');
  const [newLimitVal, setNewLimitVal] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  // Custom Category state
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState('expense');
  const [savingCat, setSavingCat] = useState(false);

  // Recurring Expense state
  const [showRecForm, setShowRecForm] = useState(false);
  const [recForm, setRecForm] = useState({
    title: '',
    amount: '',
    category: 'Subscriptions',
    paymentMethod: 'online',
    paymentChannel: 'UPI',
    frequency: 'monthly',
    nextDueDate: getTodayInputDate(),
    notes: '',
  });
  const [savingRec, setSavingRec] = useState(false);

  // Savings Goal state
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalForm, setGoalForm] = useState({
    title: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: '',
    notes: '',
  });
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalAddInputs, setGoalAddInputs] = useState({});

  useEffect(() => {
    setMonthlyAmount(budget.budgetAmount !== null ? String(budget.budgetAmount) : '');
    setCatLimits(
      (budget.categoryLimits || []).map((c) => ({ category: c.category, limit: String(c.limit) }))
    );
  }, [budget.budgetAmount, budget.categoryLimits]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setSavingBudget(true);
    try {
      await api.put('/finance/budget', {
        month,
        year,
        amount: monthlyAmount === '' ? 0 : Number(monthlyAmount),
        currency,
        categoryLimits: catLimits
          .filter((c) => c.category && Number(c.limit) > 0)
          .map((c) => ({ category: c.category, limit: Number(c.limit) })),
      });
      showToast('Monthly and category budgets saved.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save budget.'), 'error');
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddCategoryLimit = () => {
    if (!newLimitCat || !Number(newLimitVal) || Number(newLimitVal) <= 0) return;
    setCatLimits((prev) => {
      const exists = prev.some((c) => c.category === newLimitCat);
      if (exists) {
        return prev.map((c) => (c.category === newLimitCat ? { ...c, limit: newLimitVal } : c));
      }
      return [...prev, { category: newLimitCat, limit: newLimitVal }];
    });
    setNewLimitVal('');
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSavingCat(true);
    try {
      await api.post('/finance/categories', { name: catName.trim(), type: catType });
      setCatName('');
      showToast('Custom category added.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not create category.'), 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.delete(`/finance/categories/${id}`);
      showToast('Custom category removed.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete category.'), 'error');
    }
  };

  const handleCreateRecurring = async (e) => {
    e.preventDefault();
    setSavingRec(true);
    try {
      await api.post('/finance/recurring', {
        ...recForm,
        amount: Number(recForm.amount),
      });
      setRecForm({
        title: '',
        amount: '',
        category: 'Subscriptions',
        paymentMethod: 'online',
        paymentChannel: 'UPI',
        frequency: 'monthly',
        nextDueDate: getTodayInputDate(),
        notes: '',
      });
      setShowRecForm(false);
      showToast('Recurring expense added.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not add recurring expense.'), 'error');
    } finally {
      setSavingRec(false);
    }
  };

  const handleRecordRecurring = async (id) => {
    try {
      await api.post(`/finance/recurring/${id}/record`);
      showToast('Recurring payment recorded as an expense!');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not record payment.'), 'error');
    }
  };

  const handleDeleteRecurring = async (id) => {
    try {
      await api.delete(`/finance/recurring/${id}`);
      showToast('Recurring expense deleted.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete recurring expense.'), 'error');
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    setSavingGoal(true);
    try {
      await api.post('/finance/goals', {
        title: goalForm.title.trim(),
        targetAmount: Number(goalForm.targetAmount),
        currentAmount: Number(goalForm.currentAmount) || 0,
        targetDate: goalForm.targetDate || undefined,
        notes: goalForm.notes.trim(),
      });
      setGoalForm({ title: '', targetAmount: '', currentAmount: '0', targetDate: '', notes: '' });
      setShowGoalForm(false);
      showToast('Savings goal created.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not create goal.'), 'error');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleAddGoalProgress = async (goalId) => {
    const val = Number(goalAddInputs[goalId]);
    if (!val || val <= 0) return;
    try {
      await api.put(`/finance/goals/${goalId}`, { addAmount: val });
      setGoalAddInputs((p) => ({ ...p, [goalId]: '' }));
      showToast('Savings goal progress updated.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update goal.'), 'error');
    }
  };

  const handleDeleteGoal = async (goalId) => {
    try {
      await api.delete(`/finance/goals/${goalId}`);
      showToast('Savings goal deleted.');
      onReload();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete goal.'), 'error');
    }
  };

  const comparison = analytics.comparison;

  return (
    <div className="space-y-6">
      {/* 1. MONTHLY BUDGET & CATEGORY LIMITS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveBudget}
          className="lg:col-span-7 rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#521B25]">
                Monthly &amp; Category Budgets
              </h2>
              <p className="text-xs text-[#6E585B]">
                Spending limits for {MONTH_NAMES[month - 1]} {year} (excludes income automatically).
              </p>
            </div>
            <button
              type="submit"
              disabled={savingBudget}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingBudget ? 'Saving...' : 'Save Budget'}</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E585B] mb-1">
              Overall Monthly Spending Budget ({currency})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={monthlyAmount}
              onChange={(e) => setMonthlyAmount(e.target.value)}
              placeholder="e.g. 15000"
              className="w-full sm:max-w-xs px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm font-medium text-[#2D1418]"
            />
          </div>

          {/* Category-specific limits */}
          <div className="pt-3 border-t border-[#EFE5D7] space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#521B25]">
              Category-Specific Spending Limits
            </p>
            <div className="flex flex-wrap gap-2">
              <select
                value={newLimitCat}
                onChange={(e) => setNewLimitCat(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
              >
                {(categories.expense || []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                step="0.01"
                value={newLimitVal}
                onChange={(e) => setNewLimitVal(e.target.value)}
                placeholder="Limit amount"
                className="w-36 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
              />
              <button
                type="button"
                onClick={handleAddCategoryLimit}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#EFE5D7] hover:bg-[#521B25] hover:text-[#FAF6F0] text-xs font-medium text-[#521B25] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Limit
              </button>
            </div>

            {catLimits.length === 0 ? (
              <p className="text-xs text-[#6E585B]">
                No category-specific limits configured yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {catLimits.map((item) => {
                  const live = (budget.categoryLimits || []).find(
                    (c) => c.category === item.category
                  );
                  const spent = live?.spent ?? 0;
                  const limitNum = Number(item.limit) || 0;
                  const pct = limitNum > 0 ? Math.round((spent / limitNum) * 100) : 0;
                  const barCls =
                    pct >= 100 ? 'bg-[#B4232E]' : pct >= 80 ? 'bg-[#C47B2B]' : 'bg-[#521B25]';
                  return (
                    <div
                      key={item.category}
                      className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE5D7] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#2D1418]">{item.category}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[#6E585B]">
                            {formatCurrency(spent, currency)} / {formatCurrency(limitNum, currency)}{' '}
                            ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCatLimits((p) => p.filter((x) => x.category !== item.category))
                            }
                            className="text-[#6E585B] hover:text-[#A61E2B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFE5D7] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barCls}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>

        {/* Month Comparison Card */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#521B25]">
              Month Comparison
            </h2>
            <p className="text-xs text-[#6E585B]">
              {MONTH_NAMES[month - 1]} {year} vs {comparison.previousLabel}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#EFE5D7]">
              <p className="text-[#6E585B]">Income</p>
              <p className="font-display text-xl font-semibold text-[#1D6B44] mt-1">
                {formatCurrency(comparison.currentIncome, currency)}
              </p>
              <p className="text-[11px] text-[#6E585B] mt-0.5">
                Prev: {formatCurrency(comparison.previousIncome, currency)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#EFE5D7]">
              <p className="text-[#6E585B]">Expenses</p>
              <p className="font-display text-xl font-semibold text-[#A61E2B] mt-1">
                {formatCurrency(comparison.currentExpenses, currency)}
              </p>
              <p className="text-[11px] text-[#6E585B] mt-0.5">
                Prev: {formatCurrency(comparison.previousExpenses, currency)}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#EFE5D7] flex items-center justify-between text-xs">
            <span className="text-[#6E585B]">Savings Rate</span>
            <span className="font-semibold text-[#2D1418]">
              {comparison.currentSavingsRate !== null ? `${comparison.currentSavingsRate}%` : '—'}{' '}
              <span className="font-normal text-[#6E585B]">
                (Prev:{' '}
                {comparison.previousSavingsRate !== null
                  ? `${comparison.previousSavingsRate}%`
                  : '—'}
                )
              </span>
            </span>
          </div>

          {comparison.categories.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E585B]">
                Category Deltas
              </p>
              <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1 text-xs">
                {comparison.categories.map((c) => (
                  <li key={c.category} className="flex items-center justify-between">
                    <span className="text-[#2D1418] truncate">{c.category}</span>
                    <span className="shrink-0">
                      <span className="font-medium text-[#2D1418]">
                        {formatCurrency(c.current, currency)}
                      </span>{' '}
                      <span
                        className={
                          c.delta > 0
                            ? 'text-[#A61E2B]'
                            : c.delta < 0
                              ? 'text-[#1D6B44]'
                              : 'text-[#6E585B]'
                        }
                      >
                        ({c.delta >= 0 ? '+' : '-'}
                        {formatCurrency(Math.abs(c.delta), currency)})
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* 2. SAVINGS GOALS & RECURRING EXPENSES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Savings Goals */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#722D3B]" />
                <h2 className="font-display text-2xl font-semibold text-[#521B25]">
                  Savings Goals
                </h2>
              </div>
              <p className="text-xs text-[#6E585B]">
                Tracked separately from wallet balances unless you record a transaction.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGoalForm((p) => !p)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Goal
            </button>
          </div>

          {showGoalForm && (
            <form
              onSubmit={handleCreateGoal}
              className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#DFD0BC] space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={goalForm.title}
                  onChange={(e) => setGoalForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Emergency Fund, New Laptop"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={goalForm.targetAmount}
                  onChange={(e) => setGoalForm((p) => ({ ...p, targetAmount: e.target.value }))}
                  placeholder="Target amount"
                  className="px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                />
                <input
                  type="number"
                  min="0"
                  value={goalForm.currentAmount}
                  onChange={(e) => setGoalForm((p) => ({ ...p, currentAmount: e.target.value }))}
                  placeholder="Already saved"
                  className="px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-[#6E585B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGoal}
                  className="px-4 py-1.5 rounded-lg bg-[#521B25] text-[#FAF6F0] text-xs font-medium cursor-pointer"
                >
                  {savingGoal ? 'Saving...' : 'Create Goal'}
                </button>
              </div>
            </form>
          )}

          {goals.length === 0 ? (
            <p className="text-xs text-[#6E585B] py-6 text-center bg-[#FAF6F0] rounded-xl border border-dashed border-[#DFD0BC]">
              Create personal savings goals like an Emergency Fund, Laptop, or Travel.
            </p>
          ) : (
            <div className="space-y-3">
              {goals.map((g) => (
                <div
                  key={g._id}
                  className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#EFE5D7] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#2D1418]">{g.title}</p>
                      <p className="text-xs text-[#6E585B]">
                        {formatCurrency(g.currentAmount, currency)} saved of{' '}
                        {formatCurrency(g.targetAmount, currency)} &middot;{' '}
                        {formatCurrency(g.remainingAmount, currency)} remaining
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#1D6B44]">
                        {g.progressPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(g._id)}
                        className="text-[#6E585B] hover:text-[#A61E2B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE5D7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1D6B44]"
                      style={{ width: `${g.progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      min="1"
                      placeholder="Add savings..."
                      value={goalAddInputs[g._id] || ''}
                      onChange={(e) =>
                        setGoalAddInputs((p) => ({ ...p, [g._id]: e.target.value }))
                      }
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddGoalProgress(g._id)}
                      className="px-3 py-1.5 rounded-lg bg-[#1D6B44] hover:bg-[#165435] text-[#FAF6F0] text-xs font-medium cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recurring Expenses */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-[#722D3B]" />
                <h2 className="font-display text-2xl font-semibold text-[#521B25]">
                  Recurring Expenses
                </h2>
              </div>
              <p className="text-xs text-[#6E585B]">
                Subscriptions, rent, bills &amp; upcoming payment reminders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRecForm((p) => !p)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Bill
            </button>
          </div>

          {showRecForm && (
            <form
              onSubmit={handleCreateRecurring}
              className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#DFD0BC] space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={recForm.title}
                  onChange={(e) => setRecForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Internet Bill, Rent, Spotify"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={recForm.amount}
                  onChange={(e) => setRecForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="Amount"
                  className="px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                />
                <input
                  type="date"
                  required
                  value={recForm.nextDueDate}
                  onChange={(e) => setRecForm((p) => ({ ...p, nextDueDate: e.target.value }))}
                  className="px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                />
                <select
                  value={recForm.category}
                  onChange={(e) => setRecForm((p) => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                >
                  {(categories.expense || []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={recForm.frequency}
                  onChange={(e) => setRecForm((p) => ({ ...p, frequency: e.target.value }))}
                  className="px-3 py-2 rounded-xl bg-[#FFFCF8] border border-[#D9C8B4] text-xs"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecForm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-[#6E585B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRec}
                  className="px-4 py-1.5 rounded-lg bg-[#521B25] text-[#FAF6F0] text-xs font-medium cursor-pointer"
                >
                  {savingRec ? 'Saving...' : 'Save Bill'}
                </button>
              </div>
            </form>
          )}

          {recurring.length === 0 ? (
            <p className="text-xs text-[#6E585B] py-6 text-center bg-[#FAF6F0] rounded-xl border border-dashed border-[#DFD0BC]">
              No recurring expenses tracked yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {recurring.map((r) => (
                <li
                  key={r._id}
                  className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#EFE5D7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#2D1418]">{r.title}</p>
                      {r.isDueSoon && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF4E5] text-[#9A5B13] text-[10px] font-medium">
                          <Bell className="w-3 h-3" />
                          {r.daysUntilDue < 0
                            ? 'Overdue'
                            : r.daysUntilDue === 0
                              ? 'Due Today'
                              : `In ${r.daysUntilDue}d`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E585B] mt-0.5">
                      {formatCurrency(r.amount, currency)} &middot; {r.category} &middot; Next:{' '}
                      {formatDateDisplay(r.nextDueDate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRecordRecurring(r._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Record Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecurring(r._id)}
                      className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#A61E2B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 3. CUSTOM CATEGORIES MANAGER */}
      <section className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-[#722D3B]" />
          <h2 className="font-display text-2xl font-semibold text-[#521B25]">
            Custom Categories
          </h2>
        </div>

        <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-2.5">
          <select
            value={catType}
            onChange={(e) => setCatType(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
          >
            <option value="expense">Expense Category</option>
            <option value="income">Income Category</option>
          </select>
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category name (e.g. Pet Care, Dividends)"
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
          />
          <button
            type="submit"
            disabled={savingCat}
            className="px-4 py-2 rounded-xl bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium cursor-pointer"
          >
            {savingCat ? 'Adding...' : 'Add Category'}
          </button>
        </form>

        {(categories.custom || []).length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {categories.custom.map((c) => (
              <span
                key={c._id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FAF6F0] border border-[#DFD0BC] text-xs text-[#2D1418]"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    c.type === 'income' ? 'bg-[#1D6B44]' : 'bg-[#A61E2B]'
                  }`}
                />
                <span>{c.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c._id)}
                  className="text-[#6E585B] hover:text-[#A61E2B] cursor-pointer"
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
