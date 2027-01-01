import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Banknote,
  BarChart3,
  Landmark,
  Lightbulb,
  Pencil,
  PieChart as PieIcon,
  PlusCircle,
  MinusCircle,
  Sliders,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatDateDisplay, MONTH_NAMES } from '../../../utils/formatters';

const DONUT_COLORS = [
  '#521B25',
  '#C98A55',
  '#6E9E8B',
  '#5E86A8',
  '#A5676C',
  '#8C7B6B',
  '#722D3B',
  '#B69882',
];

const formatDelta = (value, currency) => {
  const sign = value >= 0 ? '+' : '-';
  return `${sign}${formatCurrency(Math.abs(value), currency)}`;
};

export const OverviewTab = ({
  overview,
  currency,
  month,
  year,
  onOpenAddTx,
  onEditTx,
  onDeleteTx,
  onOpenWallets,
  onGoToTab,
}) => {
  const { wallet, summary, budget, analytics, insights, recentTransactions } = overview;

  const budgetBadge = (() => {
    if (budget.budgetAmount === null) {
      return { label: 'Not Set', cls: 'bg-[#EFE5D7] text-[#6E585B]' };
    }
    if (budget.warningLevel === 'over_100') {
      return { label: 'Over Budget', cls: 'bg-[#FDECEC] text-[#A61E2B]' };
    }
    if (budget.warningLevel === 'warning_90') {
      return { label: '90%+ Used', cls: 'bg-[#FDECEC] text-[#A61E2B]' };
    }
    if (budget.warningLevel === 'warning_80') {
      return { label: '80%+ Warning', cls: 'bg-[#FEF4E5] text-[#9A5B13]' };
    }
    return { label: 'On Track', cls: 'bg-[#E6F4EC] text-[#1D6B44]' };
  })();

  const budgetBarColor =
    budget.warningLevel === 'over_100' || budget.warningLevel === 'warning_90'
      ? 'bg-[#B4232E]'
      : budget.warningLevel === 'warning_80'
        ? 'bg-[#C47B2B]'
        : 'bg-[#521B25]';

  return (
    <div className="space-y-6">
      {/* ROW 1: THREE WALLET BALANCE CARDS (Online, Cash, Total Available) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Online Balance */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs hover:border-[#D3C1AC] transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F3ECE2] border border-[#E6DACB] flex items-center justify-center text-[#521B25]">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#2D1418]">Online Balance</p>
                <p className="text-[11px] text-[#6E585B]">via Bank / UPI / Digital Wallet</p>
              </div>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-[#1D6B44] mt-1 shrink-0" />
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-[#2D1418] mt-5">
            {formatCurrency(wallet.onlineBalance, currency)}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium ${
                wallet.monthDelta.online >= 0 ? 'text-[#1D6B44]' : 'text-[#A61E2B]'
              }`}
            >
              {wallet.monthDelta.online >= 0 ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
              {formatDelta(wallet.monthDelta.online, currency)} this month
            </span>
            <button
              type="button"
              onClick={onOpenWallets}
              className="text-[11px] text-[#6E585B] hover:text-[#521B25] underline cursor-pointer"
            >
              Opening: {formatCurrency(wallet.openingOnline, currency)}
            </button>
          </div>
        </div>

        {/* Cash Balance */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs hover:border-[#D3C1AC] transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F3ECE2] border border-[#E6DACB] flex items-center justify-center text-[#521B25]">
                <Banknote className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#2D1418]">Cash Balance</p>
                <p className="text-[11px] text-[#6E585B]">Physical Cash</p>
              </div>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-[#C6B7A2] mt-1 shrink-0" />
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-[#2D1418] mt-5">
            {formatCurrency(wallet.cashBalance, currency)}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium ${
                wallet.monthDelta.cash >= 0 ? 'text-[#1D6B44]' : 'text-[#A61E2B]'
              }`}
            >
              {wallet.monthDelta.cash >= 0 ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
              {formatDelta(wallet.monthDelta.cash, currency)} this month
            </span>
            <button
              type="button"
              onClick={onOpenWallets}
              className="text-[11px] text-[#6E585B] hover:text-[#521B25] underline cursor-pointer"
            >
              Opening: {formatCurrency(wallet.openingCash, currency)}
            </button>
          </div>
        </div>

        {/* Total Available Balance (Primary Burgundy Card) */}
        <div className="rounded-2xl bg-[#521B25] text-[#FAF6F0] border border-[#722D3B] p-5 shadow-sm relative overflow-hidden">
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-[#722D3B]/80 border border-[#C6B7A2]/25 flex items-center justify-center text-[#EFE5D7]">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#FAF6F0]">Total Available Balance</p>
              <p className="text-[11px] text-[#E7D8C3]/80">Online + Cash</p>
            </div>
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF6F0] mt-5 relative z-10">
            {formatCurrency(wallet.totalBalance, currency)}
          </p>
          <p className="inline-flex items-center gap-1 text-xs font-medium text-[#E7D8C3] mt-2 relative z-10">
            {wallet.monthDelta.total >= 0 ? (
              <ArrowUp className="w-3.5 h-3.5 text-[#86DFAD]" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5 text-[#F6A5AC]" />
            )}
            <span>{formatDelta(wallet.monthDelta.total, currency)} net this month</span>
          </p>
        </div>
      </section>

      {/* ROW 2: MONTHLY BUDGET | INCOME & EXPENSES | YOUR FINANCIAL INSIGHTS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly Budget Card */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2D1418]">
              <PieIcon className="w-4 h-4 text-[#722D3B]" />
              <span>Monthly Budget</span>
            </div>
            <button
              type="button"
              onClick={() => onGoToTab('budgets')}
              className="text-xs font-medium text-[#722D3B] hover:text-[#521B25] underline underline-offset-2 cursor-pointer"
            >
              Edit Budget
            </button>
          </div>

          {budget.budgetAmount !== null ? (
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#2D1418]">
                  {formatCurrency(budget.totalExpenses, currency)}{' '}
                  <span className="text-base font-sans font-normal text-[#6E585B]">
                    / {formatCurrency(budget.budgetAmount, currency)}
                  </span>
                </p>
                <span className="text-sm font-semibold text-[#521B25]">
                  {budget.usagePercent ?? 0}%
                </span>
              </div>

              <div className="mt-3 h-2.5 rounded-full bg-[#EFE5D7] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${budgetBarColor}`}
                  style={{ width: `${Math.min(100, budget.usagePercent || 0)}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-[#6E585B]">
                  {budget.isOverBudget
                    ? `Exceeded by ${formatCurrency(Math.abs(budget.remainingBudget), currency)}`
                    : `${formatCurrency(budget.remainingBudget, currency)} remaining`}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${budgetBadge.cls}`}>
                  {budgetBadge.label}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-3">
              <p className="text-sm text-[#6E585B]">
                No spending budget set for {MONTH_NAMES[month - 1]} {year}.
              </p>
              <button
                type="button"
                onClick={() => onGoToTab('budgets')}
                className="mt-3 px-3.5 py-2 rounded-xl bg-[#EFE5D7] hover:bg-[#521B25] hover:text-[#FAF6F0] text-xs font-medium text-[#521B25] transition-colors cursor-pointer"
              >
                Set Monthly Budget
              </button>
            </div>
          )}
        </div>

        {/* Total Income & Total Expenses Card */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col justify-between">
          <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#EFE5D7]">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#6E585B]">
                <span className="w-5 h-5 rounded-full bg-[#E6F4EC] text-[#1D6B44] inline-flex items-center justify-center">
                  <ArrowUp className="w-3 h-3" />
                </span>
                <span>Total Income</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#2D1418] mt-2">
                {formatCurrency(summary.totalIncome, currency)}
              </p>
              <p className="text-[11px] mt-1 text-[#1D6B44]">
                {summary.incomeChangePercent !== null
                  ? `${summary.incomeChangePercent >= 0 ? '+' : ''}${summary.incomeChangePercent}% vs last month`
                  : `${summary.incomeCount} income record${summary.incomeCount === 1 ? '' : 's'}`}
              </p>
            </div>

            <div className="pl-4 border-l border-[#EFE5D7]">
              <div className="flex items-center gap-1.5 text-xs text-[#6E585B]">
                <span className="w-5 h-5 rounded-full bg-[#FDECEC] text-[#A61E2B] inline-flex items-center justify-center">
                  <ArrowDown className="w-3 h-3" />
                </span>
                <span>Total Expenses</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#2D1418] mt-2">
                {formatCurrency(summary.totalExpenses, currency)}
              </p>
              <p className="text-[11px] mt-1 text-[#A61E2B]">
                {summary.expenseChangePercent !== null
                  ? `${summary.expenseChangePercent >= 0 ? '+' : ''}${summary.expenseChangePercent}% vs last month`
                  : `${summary.expenseCount} expense record${summary.expenseCount === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#6E585B]">
              Net Cash Flow:{' '}
              <strong
                className={summary.netCashFlow >= 0 ? 'text-[#1D6B44]' : 'text-[#A61E2B]'}
              >
                {formatDelta(summary.netCashFlow, currency)}
              </strong>
            </span>
            <span className="text-[#6E585B]">
              Savings Rate:{' '}
              <strong className="text-[#2D1418]">
                {summary.savingsRate !== null ? `${summary.savingsRate}%` : '—'}
              </strong>
            </span>
          </div>
        </div>

        {/* Your Financial Insights Card */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2D1418]">
              <Lightbulb className="w-4 h-4 text-[#722D3B]" />
              <span>Your Financial Insights</span>
            </div>
            <Sparkles className="w-4 h-4 text-[#722D3B]/70" />
          </div>

          {insights.length === 0 ? (
            <p className="text-xs text-[#6E585B] my-auto leading-relaxed">
              Record income and expenses in {MONTH_NAMES[month - 1]} {year} to unlock real,
              data-backed financial observations.
            </p>
          ) : (
            <ul className="space-y-2.5 text-xs text-[#2D1418] leading-relaxed">
              {insights.slice(0, 4).map((item) => (
                <li key={item.id} className="flex items-start gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                      item.tone === 'positive'
                        ? 'bg-[#1D6B44]'
                        : item.tone === 'danger'
                          ? 'bg-[#B4232E]'
                          : item.tone === 'warning'
                            ? 'bg-[#C47B2B]'
                            : 'bg-[#521B25]'
                    }`}
                  />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ROW 3: THREE ANALYTICS CHARTS (Donut, Income vs Expense Bar, Daily Line) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Category-wise Spending Donut */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2D1418]">
              <PieIcon className="w-4 h-4 text-[#722D3B]" />
              <span>Category-wise Spending</span>
            </div>
            <span className="text-xs text-[#6E585B]">
              {MONTH_NAMES[month - 1]} {year}
            </span>
          </div>

          {analytics.categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-xs text-[#6E585B]">
              No expenses recorded this month.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3 flex-1">
                <div className="relative h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.categoryBreakdown}
                        dataKey="total"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={44}
                        outerRadius={68}
                        paddingAngle={2}
                      >
                        {analytics.categoryBreakdown.map((entry, idx) => (
                          <Cell
                            key={entry.category}
                            fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => [formatCurrency(val, currency), 'Spent']}
                        contentStyle={{
                          backgroundColor: '#FFFCF8',
                          border: '1px solid #DFD0BC',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="font-display text-lg font-semibold text-[#2D1418]">
                      {formatCurrency(summary.totalExpenses, currency)}
                    </span>
                    <span className="text-[10px] text-[#6E585B]">Total</span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs">
                  {analytics.categoryBreakdown.slice(0, 5).map((cat, idx) => (
                    <li key={cat.category} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="truncate text-[#2D1418]">{cat.category}</span>
                      </span>
                      <span className="text-[#6E585B] shrink-0">
                        {cat.percent}% &middot; {formatCurrency(cat.total, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 pt-3 border-t border-[#EFE5D7] flex items-center justify-between text-[11px] text-[#6E585B]">
                <span>
                  Highest:{' '}
                  <strong className="text-[#2D1418]">
                    {analytics.highestCategory?.category || '—'}
                  </strong>
                </span>
                <span>
                  Lowest:{' '}
                  <strong className="text-[#2D1418]">
                    {analytics.lowestCategory?.category || '—'}
                  </strong>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Income vs Expense Bar Chart */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2D1418]">
              <BarChart3 className="w-4 h-4 text-[#722D3B]" />
              <span>Income vs Expense</span>
            </div>
            <div className="flex items-center gap-2.5 text-[11px] text-[#6E585B]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#1D6B44]" />
                Income
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#521B25]" />
                Expenses
              </span>
            </div>
          </div>

          <div className="h-44 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.incomeVsExpense}
                margin={{ top: 8, right: 6, left: -20, bottom: 0 }}
                barGap={4}
              >
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6E585B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#6E585B', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(value, currency),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFCF8',
                    border: '1px solid #DFD0BC',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" fill="#1D6B44" radius={[6, 6, 0, 0]} maxBarSize={20} />
                <Bar dataKey="expense" fill="#521B25" radius={[6, 6, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-[#EFE5D7] flex items-center justify-between text-[11px] text-[#6E585B]">
            <span>
              Online Exp:{' '}
              <strong className="text-[#2D1418]">
                {formatCurrency(analytics.paymentMethods.onlineExpenses, currency)}
              </strong>
            </span>
            <span>
              Cash Exp:{' '}
              <strong className="text-[#2D1418]">
                {formatCurrency(analytics.paymentMethods.cashExpenses, currency)}
              </strong>
            </span>
          </div>
        </div>

        {/* Daily Spending Trend Line Chart */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2D1418]">
              <TrendingUp className="w-4 h-4 text-[#722D3B]" />
              <span>Daily Spending Trend</span>
            </div>
            <span className="text-xs text-[#6E585B]">
              Avg {formatCurrency(summary.avgDailyExpense, currency)}/day
            </span>
          </div>

          <div className="h-44 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={analytics.dailyTrend}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#6E585B', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={4}
                />
                <YAxis tick={{ fill: '#6E585B', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  labelFormatter={(day) => `${MONTH_NAMES[month - 1]} ${day}, ${year}`}
                  formatter={(val) => [formatCurrency(val, currency), 'Spent']}
                  contentStyle={{
                    backgroundColor: '#FFFCF8',
                    border: '1px solid #DFD0BC',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#521B25"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#521B25' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-[#EFE5D7] flex items-center justify-between text-[11px] text-[#6E585B]">
            <span>
              Peak:{' '}
              <strong className="text-[#2D1418]">
                {analytics.peakDay
                  ? `Day ${analytics.peakDay.day} (${formatCurrency(analytics.peakDay.amount, currency)})`
                  : 'None'}
              </strong>
            </span>
            <span>
              {summary.transactionCount} transaction{summary.transactionCount === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </section>

      {/* ROW 4: RECENT TRANSACTIONS | QUICK ACTIONS | BUDGET STATUS & PAYMENT MIX */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Transactions (6 cols) */}
        <div className="lg:col-span-6 rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#2D1418]">Recent Transactions</h2>
            <button
              type="button"
              onClick={() => onGoToTab('transactions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#722D3B] hover:text-[#521B25] cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6E585B] rounded-2xl bg-[#FAF6F0] border border-dashed border-[#DFD0BC]">
              No transactions recorded for {MONTH_NAMES[month - 1]} {year} yet.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFE5D7]">
              {recentTransactions.map((tx) => {
                const isInc = tx.type === 'income';
                return (
                  <li key={tx._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          isInc
                            ? 'bg-[#E6F4EC] text-[#1D6B44]'
                            : 'bg-[#FDECEC] text-[#A61E2B]'
                        }`}
                      >
                        {isInc ? (
                          <ArrowUp className="w-4 h-4" />
                        ) : (
                          <ArrowDown className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-[#2D1418] truncate">
                            {tx.title}
                          </p>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                              isInc
                                ? 'bg-[#E6F4EC] text-[#1D6B44]'
                                : 'bg-[#FDECEC] text-[#A61E2B]'
                            }`}
                          >
                            {isInc ? 'Income' : 'Expense'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6E585B] truncate mt-0.5">
                          {tx.paymentMethod === 'online'
                            ? tx.paymentChannel || 'Online'
                            : 'Cash'}{' '}
                          &middot; {tx.category} &middot; {formatDateDisplay(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-semibold ${
                          isInc ? 'text-[#1D6B44]' : 'text-[#A61E2B]'
                        }`}
                      >
                        {isInc ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditTx(tx)}
                        className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#521B25] hover:bg-[#EFE5D7] cursor-pointer"
                        aria-label={`Edit ${tx.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTx(tx)}
                        className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#A61E2B] hover:bg-[#FDECEC] cursor-pointer"
                        aria-label={`Delete ${tx.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Quick Actions (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#2D1418]">Quick Actions</h2>
            <p className="text-xs text-[#6E585B] mt-1">
              Record credits, debits, or adjust your budgets and wallet setup.
            </p>
          </div>

          <div className="space-y-2.5 mt-5">
            <button
              type="button"
              onClick={() => onOpenAddTx('income')}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#E6F4EC] border border-[#E5D7C6] text-xs font-medium text-[#2D1418] transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#1D6B44]" />
              <span>Add Income</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAddTx('expense')}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#FDECEC] border border-[#E5D7C6] text-xs font-medium text-[#2D1418] transition-colors cursor-pointer"
            >
              <MinusCircle className="w-4 h-4 text-[#A61E2B]" />
              <span>Add Expense</span>
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('budgets')}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#EFE5D7] border border-[#E5D7C6] text-xs font-medium text-[#2D1418] transition-colors cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-[#521B25]" />
              <span>Manage Budget &amp; Goals</span>
            </button>
          </div>
        </div>

        {/* Budget Status & Payment Method Analysis (3 cols) */}
        <div
          className={`lg:col-span-3 rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${
            budget.warningLevel === 'over_100' || budget.warningLevel === 'warning_90'
              ? 'bg-[#FDF0F1] border-[#E8BFC3]'
              : 'bg-[#FAF1EE] border-[#E6D4CE]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#521B25]">
              <AlertTriangle className="w-4 h-4 text-[#A61E2B]" />
              <span>Budget Status</span>
            </div>
            <p className="text-xs text-[#521B25]/85 mt-2 leading-relaxed">
              {budget.budgetAmount !== null
                ? budget.isOverBudget
                  ? `You have exceeded your ${formatCurrency(budget.budgetAmount, currency)} monthly budget by ${formatCurrency(Math.abs(budget.remainingBudget), currency)}.`
                  : `You are at ${budget.usagePercent ?? 0}% of your monthly budget with ${formatCurrency(budget.remainingBudget, currency)} remaining.`
                : 'Set a monthly budget to monitor spending limits and receive 80% / 90% / 100% alerts.'}
            </p>

            {/* Payment Method Breakdown */}
            <div className="mt-4 pt-3 border-t border-[#E4D1CB] space-y-1.5 text-[11px]">
              <div className="flex justify-between text-[#6E585B]">
                <span>Online Income / Exp:</span>
                <span className="font-medium text-[#2D1418]">
                  <span className="text-[#1D6B44]">
                    +{formatCurrency(analytics.paymentMethods.onlineIncome, currency)}
                  </span>{' '}
                  /{' '}
                  <span className="text-[#A61E2B]">
                    -{formatCurrency(analytics.paymentMethods.onlineExpenses, currency)}
                  </span>
                </span>
              </div>
              <div className="flex justify-between text-[#6E585B]">
                <span>Cash Income / Exp:</span>
                <span className="font-medium text-[#2D1418]">
                  <span className="text-[#1D6B44]">
                    +{formatCurrency(analytics.paymentMethods.cashIncome, currency)}
                  </span>{' '}
                  /{' '}
                  <span className="text-[#A61E2B]">
                    -{formatCurrency(analytics.paymentMethods.cashExpenses, currency)}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToTab('budgets')}
            className="mt-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium transition-colors cursor-pointer"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
};
