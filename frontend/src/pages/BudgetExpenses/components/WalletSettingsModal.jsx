import { useEffect, useState } from 'react';
import { Banknote, Landmark, Wallet, X } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const WalletSettingsModal = ({
  open,
  onClose,
  wallet,
  currency = 'INR',
  onSave,
  saving = false,
}) => {
  const [openingOnline, setOpeningOnline] = useState('0');
  const [openingCash, setOpeningCash] = useState('0');
  const [defaultOnlineChannel, setDefaultOnlineChannel] = useState('UPI');

  useEffect(() => {
    if (!open || !wallet) return;
    setOpeningOnline(String(wallet.openingOnline ?? 0));
    setOpeningCash(String(wallet.openingCash ?? 0));
    setDefaultOnlineChannel(wallet.defaultOnlineChannel || 'UPI');
  }, [open, wallet]);

  if (!open) return null;

  const onlineDeltaFromOpening =
    (wallet?.onlineBalance ?? 0) - (wallet?.openingOnline ?? 0);
  const cashDeltaFromOpening = (wallet?.cashBalance ?? 0) - (wallet?.openingCash ?? 0);

  const previewOnline = (Number(openingOnline) || 0) + onlineDeltaFromOpening;
  const previewCash = (Number(openingCash) || 0) + cashDeltaFromOpening;
  const previewTotal = previewOnline + previewCash;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      openingOnline: Number(openingOnline) || 0,
      openingCash: Number(openingCash) || 0,
      defaultOnlineChannel,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D1418]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFFCF8] border border-[#E5D7C6] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#FAF6F0] border-b border-[#EFE5D7]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EFE5D7] flex items-center justify-center text-[#521B25]">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h3 id="wallet-modal-title" className="font-display text-2xl font-semibold text-[#521B25]">
                Wallet Opening Balances
              </h3>
              <p className="text-xs text-[#6E585B]">
                Adjusting opening balances recalculates totals without altering past transactions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#521B25] hover:bg-[#EFE5D7] cursor-pointer"
            aria-label="Close wallet settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#6E585B] mb-1">
              <Landmark className="w-3.5 h-3.5 text-[#521B25]" />
              <span>Initial Online Balance (Bank / UPI / Digital Wallet)</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={openingOnline}
              onChange={(e) => setOpeningOnline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm font-medium text-[#2D1418]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#6E585B] mb-1">
              <Banknote className="w-3.5 h-3.5 text-[#521B25]" />
              <span>Initial Cash Balance (Physical Cash)</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm font-medium text-[#2D1418]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E585B] mb-1">
              Default Online Payment Method
            </label>
            <select
              value={defaultOnlineChannel}
              onChange={(e) => setDefaultOnlineChannel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D9C8B4] text-sm text-[#2D1418]"
            >
              {(wallet?.onlineMethods || ['Bank Account', 'UPI', 'Digital Wallet', 'Other Online']).map(
                (ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Live preview of recalculated available balances */}
          <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D7C6] space-y-2 text-xs">
            <p className="font-semibold text-[#521B25] uppercase tracking-wider text-[11px]">
              Recalculated Available Balances
            </p>
            <div className="flex justify-between text-[#6E585B]">
              <span>Online Available:</span>
              <span className="font-semibold text-[#2D1418]">
                {formatCurrency(previewOnline, currency)}
              </span>
            </div>
            <div className="flex justify-between text-[#6E585B]">
              <span>Cash Available:</span>
              <span className="font-semibold text-[#2D1418]">
                {formatCurrency(previewCash, currency)}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-[#E5D7C6] text-[#521B25] font-semibold">
              <span>Total Available Balance:</span>
              <span>{formatCurrency(previewTotal, currency)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-[#D9C8B4] bg-[#FAF6F0] text-xs font-medium text-[#521B25] hover:bg-[#EFE5D7] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#521B25] hover:bg-[#722D3B] text-[#FAF6F0] text-xs font-medium disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Updating...' : 'Save Wallet Balances'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
