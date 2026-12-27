const CURRENCY_CONFIG = {
  INR: { locale: 'en-IN', symbol: '₹' },
  USD: { locale: 'en-US', symbol: '$' },
  EUR: { locale: 'de-DE', symbol: '€' },
  GBP: { locale: 'en-GB', symbol: '£' },
};

export const formatCurrency = (amount, currency = 'INR') => {
  const num = Number(amount || 0);
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  } catch {
    return `${cfg.symbol}${num.toFixed(2)}`;
  }
};

export const getCurrencySymbol = (currency = 'INR') =>
  (CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR).symbol;

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export const formatDateDisplay = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatShortDate = (dateKey) => {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2);
};

export const getTodayInputDate = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const toInputDate = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MOTIVATIONAL_QUOTES = [
  {
    text: 'Small, intentional steps taken each day quietly build the life you envision.',
    attribution: "Elevate'27",
  },
  {
    text: 'Clarity comes from action, calm comes from order, and growth comes from consistency.',
    attribution: "Elevate'27",
  },
  {
    text: 'You do not have to rush to arrive somewhere meaningful — simply keep showing up.',
    attribution: "Elevate'27",
  },
  {
    text: 'Protect your focus, honour your habits, and let steady progress speak for itself.',
    attribution: "Elevate'27",
  },
  {
    text: 'Every quiet routine you keep today is a promise kept to your future self.',
    attribution: "Elevate'27",
  },
];

export const getDailyQuote = () => {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now - new Date(now.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24)
  );
  return MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length];
};
