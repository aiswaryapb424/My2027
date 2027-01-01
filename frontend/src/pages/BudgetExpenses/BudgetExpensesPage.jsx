import { useCallback, useEffect, useState } from 'react';
import { Calendar, Download, FileText, Plus, Wallet } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatCurrency, MONTH_NAMES } from '../../utils/formatters';
import { OverviewTab } from './components/OverviewTab';
import { TransactionsTab } from './components/TransactionsTab';
import { BudgetsGoalsTab } from './components/BudgetsGoalsTab';
import { TransactionModal } from './components/TransactionModal';
import { WalletSettingsModal } from './components/WalletSettingsModal';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'budgets', label: 'Budgets, Goals & Recurring' },
];

export const BudgetExpensesPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [activeTab, setActiveTab] = useState('overview');

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txInitialType, setTxInitialType] = useState('expense');
  const [editingTx, setEditingTx] = useState(null);
  const [savingTx, setSavingTx] = useState(false);

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [savingWallet, setSavingWallet] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = overview?.currency || user?.preferences?.currency || 'INR';

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/finance/overview?month=${month}&year=${year}`);
      setOverview(data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load financial dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [month, year, showToast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const reloadAll = () => {
    fetchOverview();
    setRefreshKey((k) => k + 1);
  };

  const handleOpenAddTx = (type = 'expense') => {
    setEditingTx(null);
    setTxInitialType(type === 'income' ? 'income' : 'expense');
    setTxModalOpen(true);
  };

  const handleEditTx = (tx) => {
    setEditingTx(tx);
    setTxInitialType(tx.type === 'income' ? 'income' : 'expense');
    setTxModalOpen(true);
  };

  const handleSaveTransaction = async (payload) => {
    setSavingTx(true);
    try {
      if (editingTx) {
        await api.put(`/finance/transactions/${editingTx._id}`, payload);
        showToast('Transaction updated.');
      } else {
        await api.post('/finance/transactions', payload);
        showToast(payload.type === 'income' ? 'Income recorded.' : 'Expense recorded.');
      }
      setTxModalOpen(false);
      setEditingTx(null);
      reloadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save transaction.'), 'error');
    } finally {
      setSavingTx(false);
    }
  };

  const handleDeleteTransaction = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/finance/transactions/${deleteTarget._id}`);
      showToast('Transaction deleted.');
      setDeleteTarget(null);
      reloadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete transaction.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveWallet = async (payload) => {
    setSavingWallet(true);
    try {
      await api.put('/finance/wallet', payload);
      showToast('Wallet opening balances updated.');
      setWalletModalOpen(false);
      reloadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update wallet settings.'), 'error');
    } finally {
      setSavingWallet(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get(`/finance/export/csv?month=${month}&year=${year}`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `elevate27-finance-${year}-${String(month).padStart(2, '0')}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Monthly CSV report downloaded.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not export CSV report.'), 'error');
    }
  };

  const handleExportPdfReport = () => {
    if (!overview) return;
    const { summary, budget, analytics, insights, wallet } = overview;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      showToast('Please allow pop-ups to print or save the PDF report.', 'error');
      return;
    }

    const catRows = (analytics.categoryBreakdown || [])
      .map(
        (c) =>
          `<tr><td>${c.category}</td><td>${c.count}</td><td>${c.percent}%</td><td style="text-align:right">${formatCurrency(c.total, currency)}</td></tr>`
      )
      .join('');

    const insightRows = (insights || [])
      .map((i) => `<li>${i.text}</li>`)
      .join('');

    win.document.write(`<!doctype html>
<html>
<head>
  <title>Elevate'27 Financial Report - ${MONTH_NAMES[month - 1]} ${year}</title>
  <style>
    body { font-family: Georgia, serif; color: #2D1418; background: #FAF6F0; padding: 32px; }
    h1 { color: #521B25; margin: 0 0 4px; }
    p.sub { font-family: sans-serif; color: #6E585B; font-size: 13px; margin: 0 0 24px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; font-family: sans-serif; }
    .card { background: #FFFCF8; border: 1px solid #DFD0BC; border-radius: 12px; padding: 14px; }
    .label { font-size: 11px; text-transform: uppercase; color: #6E585B; }
    .val { font-size: 20px; font-weight: 700; color: #521B25; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 13px; background: #FFFCF8; }
    th, td { border-bottom: 1px solid #EFE5D7; padding: 10px; text-align: left; }
    th { background: #EFE5D7; color: #521B25; }
    ul { font-family: sans-serif; font-size: 13px; line-height: 1.6; }
    @media print { body { background: white; padding: 12px; } }
  </style>
</head>
<body>
  <h1>Elevate'27 &mdash; Monthly Financial Report</h1>
  <p class="sub">${MONTH_NAMES[month - 1]} ${year} &middot; Generated for ${user?.name || 'User'}</p>
  <div class="grid">
    <div class="card"><div class="label">Total Income</div><div class="val" style="color:#1D6B44">${formatCurrency(summary.totalIncome, currency)}</div></div>
    <div class="card"><div class="label">Total Expenses</div><div class="val" style="color:#A61E2B">${formatCurrency(summary.totalExpenses, currency)}</div></div>
    <div class="card"><div class="label">Net Cash Flow</div><div class="val">${formatCurrency(summary.netCashFlow, currency)}</div></div>
    <div class="card"><div class="label">Online Balance</div><div class="val">${formatCurrency(wallet.onlineBalance, currency)}</div></div>
    <div class="card"><div class="label">Cash Balance</div><div class="val">${formatCurrency(wallet.cashBalance, currency)}</div></div>
    <div class="card"><div class="label">Monthly Budget</div><div class="val">${budget.budgetAmount !== null ? `${formatCurrency(budget.budgetAmount, currency)} (${budget.usagePercent ?? 0}%)` : 'Not Set'}</div></div>
  </div>
  <h3>Category-wise Spending</h3>
  <table>
    <thead><tr><th>Category</th><th>Transactions</th><th>Share</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${catRows || '<tr><td colspan="4">No expenses recorded this month.</td></tr>'}</tbody>
  </table>
  <h3 style="margin-top:24px;">Online vs Cash Summary</h3>
  <p style="font-family:sans-serif;font-size:13px;">
    Online Expenses: <strong>${formatCurrency(analytics.paymentMethods.onlineExpenses, currency)}</strong> &middot;
    Cash Expenses: <strong>${formatCurrency(analytics.paymentMethods.cashExpenses, currency)}</strong> &middot;
    Online Income: <strong>${formatCurrency(analytics.paymentMethods.onlineIncome, currency)}</strong> &middot;
    Cash Income: <strong>${formatCurrency(analytics.paymentMethods.cashIncome, currency)}</strong>
  </p>
  <h3 style="margin-top:24px;">Financial Insights</h3>
  <ul>${insightRows || '<li>No insights available for this period yet.</li>'}</ul>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  const yearOptions = [now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div className="space-y-6">
      {/* TOP HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#722D3B] font-medium">
            Personal Finance
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#521B25] mt-1">
            Budget &amp; Expenses
          </h1>
          <p className="text-sm text-[#6E585B] mt-1">
            Track. Analyse. Plan better.
          </p>
        </div>

        {/* Right Controls: Month/Year Selector, Wallets, Add Transaction */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FFFCF8] border border-[#DFD0BC] shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#722D3B]" />
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              aria-label="Select month"
              className="bg-transparent text-xs font-medium text-[#2D1418] focus:outline-none cursor-pointer"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Select year"
              className="bg-transparent text-xs font-medium text-[#2D1418] focus:outline-none cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setWalletModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFFCF8] hover:bg-[#EFE5D7] border border-[#DFD0BC] text-xs font-medium text-[#521B25] transition-colors shadow-2xs cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Wallets</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddTx('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* TAB BAR + EXPORT ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D7C6] pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#521B25] text-[#FAF6F0] shadow-xs'
                  : 'text-[#6E585B] hover:text-[#521B25] hover:bg-[#EFE5D7]/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFCF8] hover:bg-[#EFE5D7] border border-[#DFD0BC] text-xs font-medium text-[#521B25] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdfReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFCF8] hover:bg-[#EFE5D7] border border-[#DFD0BC] text-xs font-medium text-[#521B25] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      {loading || !overview ? (
        <LoadingSpinner label="Loading your financial dashboard..." />
      ) : activeTab === 'overview' ? (
        <OverviewTab
          overview={overview}
          currency={currency}
          month={month}
          year={year}
          onOpenAddTx={handleOpenAddTx}
          onEditTx={handleEditTx}
          onDeleteTx={setDeleteTarget}
          onOpenWallets={() => setWalletModalOpen(true)}
          onGoToTab={setActiveTab}
        />
      ) : activeTab === 'transactions' ? (
        <TransactionsTab
          month={month}
          year={year}
          currency={currency}
          categories={overview.categories}
          refreshKey={refreshKey}
          onEditTx={handleEditTx}
          onDeleteTx={setDeleteTarget}
        />
      ) : (
        <BudgetsGoalsTab
          overview={overview}
          month={month}
          year={year}
          currency={currency}
          onReload={reloadAll}
        />
      )}

      {/* UNIFIED ADD / EDIT TRANSACTION MODAL (Income & Expense ONLY) */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        editingTx={editingTx}
        initialType={txInitialType}
        categories={overview?.categories || { expense: [], income: [] }}
        onlineMethods={overview?.wallet?.onlineMethods}
        defaultOnlineChannel={overview?.wallet?.defaultOnlineChannel}
        saving={savingTx}
      />

      {/* WALLET OPENING BALANCES MODAL */}
      <WalletSettingsModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        wallet={overview?.wallet}
        currency={currency}
        onSave={handleSaveWallet}
        saving={savingWallet}
      />

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" (${formatCurrency(deleteTarget.amount, currency)})? Your wallet balance and monthly totals will recalculate automatically.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDeleteTransaction}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
