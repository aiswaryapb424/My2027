import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, LogOut, User as UserIcon, Sliders } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const CURRENCIES = [
  { code: 'INR', label: 'Indian Rupee (₹)' },
  { code: 'USD', label: 'US Dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British Pound (£)' },
];

export const SettingsPage = () => {
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.preferences?.currency || 'INR');
  const [dailyWaterGoal, setDailyWaterGoal] = useState(
    String(user?.preferences?.dailyWaterGoal || 8)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setCurrency(user.preferences?.currency || 'INR');
      setDailyWaterGoal(String(user.preferences?.dailyWaterGoal || 8));
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('Display name must be at least 2 characters.', 'error');
      return;
    }
    const goalNum = parseInt(dailyWaterGoal, 10);
    if (Number.isNaN(goalNum) || goalNum < 1 || goalNum > 30) {
      showToast('Daily water intake goal must be between 1 and 30 glasses.', 'error');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/profile', {
        name: name.trim(),
        currency,
        dailyWaterGoal: goalNum,
      });
      updateUser(data.data.user);
      showToast('Settings saved successfully.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save settings.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('You have been logged out.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="max-w-2xl space-y-7">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#6A2931] font-medium">
          Preferences
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24] mt-1">
          Settings
        </h1>
        <p className="text-sm text-[#6E585B] mt-1">
          Personalise your profile, daily hydration goal, and preferred currency.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-6 sm:p-7 space-y-6 shadow-xs"
      >
        {/* Profile Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#531B24]">
            <UserIcon className="w-4 h-4 text-[#6A2931]" />
            <h2 className="font-display text-2xl font-semibold">Profile</h2>
          </div>

          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
            >
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-email"
              className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="settings-email"
              type="email"
              readOnly
              value={user?.email || ''}
              className="w-full px-4 py-2.5 rounded-xl bg-[#E7D8C3]/50 border border-[#C6B7A2]/70 text-sm text-[#6E585B] cursor-not-allowed"
            />
          </div>
        </div>

        <hr className="border-[#C6B7A2]/50" />

        {/* Preferences Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#531B24]">
            <Sliders className="w-4 h-4 text-[#6A2931]" />
            <h2 className="font-display text-2xl font-semibold">Workspace Preferences</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-water"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Daily Water Goal (Glasses)
              </label>
              <input
                id="settings-water"
                type="number"
                min={1}
                max={30}
                required
                value={dailyWaterGoal}
                onChange={(e) => setDailyWaterGoal(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-currency"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Preferred Currency
              </label>
              <select
                id="settings-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C6B7A2] text-sm font-medium text-[#531B24] hover:bg-[#E7D8C3]/70 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
