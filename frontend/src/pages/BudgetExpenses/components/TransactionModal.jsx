import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Banknote, Landmark, X } from 'lucide-react';
import { getTodayInputDate, toInputDate } from '../../../utils/formatters';

const generateIdempotencyKey = () =>
  `tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const TransactionModal = ({
  open,
  onClose,
  onSave,
  editingTx = null,
  initialType = 'expense',
  categories = { expense: [], income: [] },
  onlineMethods = ['Bank Account', 'UPI', 'Digital Wallet', 'Other Online'],
  defaultOnlineChannel = 'UPI',
  saving = false,
}) => {
  const [form, setForm] = useState({
    type: initialType,
    title: '',
    amount: '',
    paymentMethod: 'online',
    paymentChannel: defaultOnlineChannel || 'UPI',
    category: '',
    date: getTodayInputDate(),
    reference: '',
    notes: '',
    idempotencyKey: generateIdempotencyKey(),
  });

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      const txType = editingTx.type === 'income' ? 'income' : 'expense';
      const list = txType === 'income' ? categories.income : categories.expense;
      setForm({
        type: txType,
        title: editingTx.title || '',
        amount: String(editingTx.amount ?? ''),
        paymentMethod: editingTx.paymentMethod === 'cash' ? 'cash' : 'online',
        paymentChannel: editingTx.paymentChannel || defaultOnlineChannel || 'UPI',
        category: editingTx.category || list[0] || (txType === 'income' ? 'Salary' : 'Other'),
        date: toInputDate(editingTx.date) || getTodayInputDate(),
        reference: editingTx.reference || '',
        notes: editingTx.notes || '',
        idempotencyKey: '',
      });
    } else {
      const txType = initialType === 'income' ? 'income' : 'expense';
      const list = txType === 'income' ? categories.income : categories.expense;
      setForm({
        type: txType,
        title: '',
        amount: '',
        paymentMethod: 'online',
        paymentChannel: defaultOnlineChannel || 'UPI',
        category: list[0] || (txType === 'income' ? 'Salary' : 'Food & Dining'),
        date: getTodayInputDate(),
        reference: '',
        notes: '',
        idempotencyKey: generateIdempotencyKey(),
      });
    }
  }, [open, editingTx, initialType, categories, defaultOnlineChannel]);

  if (!open) return null;

  const activeCategories =
    form.type === 'income' ? categories.income || [] : categories.expense || [];

  const handleTypeChange = (nextType) => {
    const nextList = nextType === 'income' ? categories.income || [] : categories.expense || [];
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextList.includes(prev.category)
        ? prev.category
        : nextList[0] || (nextType === 'income' ? 'Other Income' : 'Other'),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      amount: Number(form.amount),
      paymentChannel: form.paymentMethod === 'online' ? form.paymentChannel : '',
    });
  };

  const isIncome = form.type === 'income';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D1418]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#FFFCF8] border border-[#E5D7C6] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#FAF6F0] border-b border-[#EFE5D7]">
          <div>
            <h3 id="tx-modal-title" className="font-display text-2xl font-semibold text-[#521B25]">
              {editingTx ? 'Edit Transaction' : 'Record Transaction'}
            </h3>
            <p className="text-xs text-[#6E585B]">
              Record an Income (Credit) or Expense (Debit) to update your balances automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#521B25] hover:bg-[#EFE5D7] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Strict 2-Type Selector: Income or Expense ONLY (no Transfer) */}
          <div className="grid grid-cols-2 gap-2.5 p-1 rounded-2xl bg-[#EFE5D7]/80 border border-[#DFD0BC]">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                !isIncome
                  ? 'bg-[#521B25] text-[#FAF6F0] shadow-xs'
                  : 'text-[#521B25]/80 hover:text-[#521B25]'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>Expense (Debit)</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                isIncome
                  ? 'bg-[#1D6B44] text-[#FAF6F0] shadow-xs'
                  : 'text-[#1D6B44]/85 hover:text-[#1D6B44]'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Income (Credit)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Transaction Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder={isIncome ? 'e.g. Monthly Salary, Freelance Project' : 'e.g. Grocery Shopping, Metro Travel'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418] focus:border-[#521B25]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Amount (INR) *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418] font-medium focus:border-[#521B25]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Transaction Date *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418] focus:border-[#521B25]"
              />
            </div>
          </div>

          {/* Payment Method: Online vs Cash */}
          <div>
            <label className="block text-xs font-medium text-[#6E585B] mb-1.5">
              Payment Method *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, paymentMethod: 'online' }))}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                  form.paymentMethod === 'online'
                    ? 'bg-[#EFE5D7] border-[#521B25] text-[#521B25]'
                    : 'bg-[#FAF6F0] border-[#DFD0BC] text-[#6E585B] hover:border-[#C6B7A2]'
                }`}
              >
                <Landmark className="w-4 h-4" />
                <span>Online</span>
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, paymentMethod: 'cash' }))}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                  form.paymentMethod === 'cash'
                    ? 'bg-[#EFE5D7] border-[#521B25] text-[#521B25]'
                    : 'bg-[#FAF6F0] border-[#DFD0BC] text-[#6E585B] hover:border-[#C6B7A2]'
                }`}
              >
                <Banknote className="w-4 h-4" />
                <span>Cash</span>
              </button>
            </div>

            {form.paymentMethod === 'online' && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {onlineMethods.map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, paymentChannel: channel }))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      form.paymentChannel === channel
                        ? 'bg-[#521B25] text-[#FAF6F0] border-[#521B25]'
                        : 'bg-[#FAF6F0] text-[#6E585B] border-[#DFD0BC] hover:border-[#521B25]/40'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category (filtered strictly by Income vs Expense) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                {isIncome ? 'Income Category *' : 'Expense Category *'}
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418] focus:border-[#521B25]"
              >
                {activeCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Reference / Description
              </label>
              <input
                type="text"
                value={form.reference}
                onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))}
                placeholder="Optional invoice, merchant, UPI ref"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418] focus:border-[#521B25]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E585B] mb-1">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Add any extra context..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418] focus:border-[#521B25] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFE5D7]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-[#D9C8B4] bg-[#FAF6F0] text-xs font-medium text-[#521B25] hover:bg-[#EFE5D7] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-5 py-2.5 rounded-xl text-xs font-medium text-[#FAF6F0] transition-colors disabled:opacity-60 cursor-pointer ${
                isIncome ? 'bg-[#1D6B44] hover:bg-[#165435]' : 'bg-[#521B25] hover:bg-[#722D3B]'
              }`}
            >
              {saving
                ? 'Saving...'
                : editingTx
                  ? 'Update Transaction'
                  : isIncome
                    ? 'Save Income'
                    : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
