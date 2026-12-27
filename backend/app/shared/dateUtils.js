/**
 * Format a Date object into local YYYY-MM-DD string.
 */
export const formatDateKey = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parse a YYYY-MM-DD string into a local Date at midnight.
 */
export const parseDateKey = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Get an array of YYYY-MM-DD strings for the last N days ending on endDateKey (inclusive).
 */
export const getLastNDays = (n, endDateKey = formatDateKey()) => {
  const end = parseDateKey(endDateKey);
  const result = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    result.push(formatDateKey(d));
  }
  return result;
};

/**
 * Calculate consecutive streak ending today or yesterday from a Set/Array of YYYY-MM-DD strings.
 */
export const calculateStreak = (dateKeys, todayKey = formatDateKey()) => {
  if (!dateKeys || dateKeys.length === 0) return 0;
  const set = dateKeys instanceof Set ? dateKeys : new Set(dateKeys);

  let current = parseDateKey(todayKey);
  if (!set.has(formatDateKey(current))) {
    // Allow streak to continue if yesterday was completed (user hasn't checked off today yet)
    current.setDate(current.getDate() - 1);
    if (!set.has(formatDateKey(current))) {
      return 0;
    }
  }

  let streak = 0;
  while (set.has(formatDateKey(current))) {
    streak += 1;
    current.setDate(current.getDate() - 1);
  }
  return streak;
};

/**
 * Start and end of a calendar day in local time.
 */
export const getDayBounds = (date = new Date()) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

/**
 * Start and end of a month (1-indexed month: 1..12).
 */
export const getMonthBounds = (year, month) => {
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
};
