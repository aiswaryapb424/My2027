import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../../api/client';
import { useToast } from '../../../store/ToastContext';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import { formatCurrency, formatDateDisplay, MONTH_NAMES } from '../../../utils/formatters';

export const TransactionsTab = ({
  month,
  year,
  currency,
  categories,
  refreshKey,
  onEditTx,
  onDeleteTx,
}) => {
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    totalCount: 0,
    totalPages: 1,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | income | expense
  const [methodFilter, setMethodFilter] = useState('all'); // all | online | cash
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortOption, setSortOption] = useState('date:desc');
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] = useState(null);

  const allCategoryOptions = Array.from(
    new Set([...(categories.expense || []), ...(categories.income || [])])
  );

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const [sortBy, sortOrder] = sortOption.split(':');
      const params = new URLSearchParams({
        month: String(month),
        year: String(year),
        type: typeFilter,
        paymentMethod: methodFilter,
        category: categoryFilter,
        sortBy,
        sortOrder,
        page: String(page),
        limit: '12',
      });
      if (search.trim()) params.append('search', search.trim());

      const { data } = await api.get(`/finance/transactions?${params.toString()}`);
      setTransactions(data.data.transactions || []);
      setPagination(data.data.pagination || { page: 1, limit: 12, totalCount: 0, totalPages: 1 });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load transactions.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [month, year, typeFilter, methodFilter, categoryFilter, sortOption, search, page, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransactions();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchTransactions, refreshKey]);

  useEffect(() => {
    setPage(1);
  }, [month, year, typeFilter, methodFilter, categoryFilter, sortOption, search]);

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#6E585B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, notes, reference..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
            />
          </div>

          {/* Type Filter (Income / Expense ONLY) */}
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by type"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
            >
              <option value="all">All Types</option>
              <option value="income">Income (Credit)</option>
              <option value="expense">Expense (Debit)</option>
            </select>
          </div>

          {/* Payment Method Filter */}
          <div className="md:col-span-2">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
            >
              <option value="all">Online &amp; Cash</option>
              <option value="online">Online Only</option>
              <option value="cash">Cash Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="md:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
            >
              <option value="All">All Categories</option>
              {allCategoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              aria-label="Sort transactions"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-xs text-[#2D1418]"
            >
              <option value="date:desc">Newest First</option>
              <option value="date:asc">Oldest First</option>
              <option value="amount:desc">Highest Amount</option>
              <option value="amount:asc">Lowest Amount</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#6E585B]">
          <span>
            Showing <strong className="text-[#2D1418]">{transactions.length}</strong> of{' '}
            <strong className="text-[#2D1418]">{pagination.totalCount}</strong> transaction
            {pagination.totalCount === 1 ? '' : 's'} in {MONTH_NAMES[month - 1]} {year}
          </span>
          {(search || typeFilter !== 'all' || methodFilter !== 'all' || categoryFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
                setMethodFilter('all');
                setCategoryFilter('All');
              }}
              className="text-[#521B25] underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Transaction Table */}
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E6DACB] shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading transactions..." />
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-14 px-6 text-center text-sm text-[#6E585B]">
            No matching transactions found for {MONTH_NAMES[month - 1]} {year}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF6F0] border-b border-[#EFE5D7] text-[11px] uppercase tracking-wider text-[#6E585B]">
                  <th className="py-3 px-4 font-semibold">Transaction</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE5D7] text-sm">
                {transactions.map((tx) => {
                  const isInc = tx.type === 'income';
                  return (
                    <tr key={tx._id} className="hover:bg-[#FAF6F0]/70 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#2D1418]">{tx.title}</p>
                        {tx.notes && (
                          <p className="text-xs text-[#6E585B] truncate max-w-[240px]">
                            {tx.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            isInc
                              ? 'bg-[#E6F4EC] text-[#1D6B44]'
                              : 'bg-[#FDECEC] text-[#A61E2B]'
                          }`}
                        >
                          {isInc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                          {isInc ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#2D1418]">{tx.category}</td>
                      <td className="py-3 px-4 text-xs text-[#6E585B]">
                        {tx.paymentMethod === 'online'
                          ? `Online${tx.paymentChannel ? ` (${tx.paymentChannel})` : ''}`
                          : 'Cash'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#6E585B] whitespace-nowrap">
                        {formatDateDisplay(tx.date)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${
                          isInc ? 'text-[#1D6B44]' : 'text-[#A61E2B]'
                        }`}
                      >
                        {isInc ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedTx(tx)}
                            className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#521B25] hover:bg-[#EFE5D7] cursor-pointer"
                            aria-label={`View details for ${tx.title}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTx(tx)}
                            className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#521B25] hover:bg-[#EFE5D7] cursor-pointer"
                            aria-label={`Edit ${tx.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTx(tx)}
                            className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#A61E2B] hover:bg-[#FDECEC] cursor-pointer"
                            aria-label={`Delete ${tx.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-[#FAF6F0] border-t border-[#EFE5D7] text-xs text-[#6E585B]">
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9C8B4] bg-[#FFFCF8] text-[#521B25] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9C8B4] bg-[#FFFCF8] text-[#521B25] disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Transaction Details Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D1418]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#FFFCF8] border border-[#E6DACB] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#FAF6F0] border-b border-[#EFE5D7]">
              <h3 className="font-display text-2xl font-semibold text-[#521B25]">
                Transaction Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#521B25] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6E585B]">Title</span>
                <span className="font-semibold text-[#2D1418]">{selectedTx.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E585B]">Type</span>
                <span
                  className={`font-semibold ${
                    selectedTx.type === 'income' ? 'text-[#1D6B44]' : 'text-[#A61E2B]'
                  }`}
                >
                  {selectedTx.type === 'income' ? 'Income (Credit)' : 'Expense (Debit)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E585B]">Amount</span>
                <span
                  className={`font-display text-xl font-semibold ${
                    selectedTx.type === 'income' ? 'text-[#1D6B44]' : 'text-[#A61E2B]'
                  }`}
                >
                  {selectedTx.type === 'income' ? '+' : '-'}
                  {formatCurrency(selectedTx.amount, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E585B]">Category</span>
                <span className="text-[#2D1418]">{selectedTx.category}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E585B]">Payment Method</span>
                <span className="text-[#2D1418]">
                  {selectedTx.paymentMethod === 'online'
                    ? `Online${selectedTx.paymentChannel ? ` · ${selectedTx.paymentChannel}` : ''}`
                    : 'Cash'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E585B]">Date</span>
                <span className="text-[#2D1418]">{formatDateDisplay(selectedTx.date)}</span>
              </div>
              {selectedTx.reference && (
                <div className="flex items-center justify-between">
                  <span className="text-[#6E585B]">Reference</span>
                  <span className="text-[#2D1418]">{selectedTx.reference}</span>
                </div>
              )}
              {selectedTx.notes && (
                <div className="pt-2 border-t border-[#EFE5D7]">
                  <p className="text-xs text-[#6E585B] mb-1">Notes</p>
                  <p className="text-xs text-[#2D1418] bg-[#FAF6F0] p-3 rounded-xl border border-[#EFE5D7]">
                    {selectedTx.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
