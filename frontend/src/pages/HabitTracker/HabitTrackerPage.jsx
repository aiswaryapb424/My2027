import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useToast } from '../../store/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmModal } from '../../components/ConfirmModal';

const CATEGORIES = [
  'Personal Growth',
  'Mindfulness',
  'Wellness',
  'Movement',
  'Reflection',
  'Productivity',
  'Learning',
  'Health & Fitness',
  'Finance',
];

const WEEKDAYS = [
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
  { idx: 0, label: 'Sun' },
];

const emptyHabitForm = (defaultFreq = 'daily') => ({
  name: '',
  category: 'Personal Growth',
  description: '',
  frequencyType: defaultFreq,
  daysOfWeek: defaultFreq === 'weekly' ? [1, 3, 5] : [0, 1, 2, 3, 4, 5, 6],
  daysPerWeek: defaultFreq === 'weekly' ? 3 : 7,
  reminderTime: '',
});

const getCurrentWeekRangeLabel = () => {
  const now = new Date();
  const jsDay = now.getDay();
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmt(mon)} – ${fmt(sun)}`;
};

export const HabitTrackerPage = () => {
  const { showToast } = useToast();
  const todayDate = new Date();
  const todayYear = todayDate.getFullYear();
  const todayMonth = todayDate.getMonth() + 1;
  const todayDay = todayDate.getDate();

  // Month navigation state
  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth); // 1-12
  const [daysInMonth, setDaysInMonth] = useState(
    new Date(todayYear, todayMonth, 0).getDate()
  );

  // Habits data state
  const [habits, setHabits] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'archived'

  // Modal state for New / Edit Habit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [form, setForm] = useState(emptyHabitForm('daily'));
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHabits = useCallback(
    async (yr = viewYear, mo = viewMonth) => {
      setLoading(true);
      try {
        const { data } = await api.get(
          `/habits?includeArchived=true&year=${yr}&month=${mo}`
        );
        setHabits(data.data.habits || []);
        setSummary(data.data.summary || null);
        setDaysInMonth(data.data.daysInMonth || new Date(yr, mo, 0).getDate());
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load habits.'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [viewYear, viewMonth, showToast]
  );

  useEffect(() => {
    fetchHabits(viewYear, viewMonth);
  }, [viewYear, viewMonth, fetchHabits]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Modal handlers
  const openCreateModal = (defaultFreq = 'daily') => {
    setEditingHabitId(null);
    setForm(emptyHabitForm(defaultFreq));
    setModalOpen(true);
  };

  const openEditModal = (habit) => {
    setEditingHabitId(habit._id);
    const freqType = habit.targetFrequency?.type === 'weekly' ? 'weekly' : 'daily';
    const dow = habit.targetFrequency?.daysOfWeek?.length
      ? habit.targetFrequency.daysOfWeek
      : [1, 3, 5];
    setForm({
      name: habit.name,
      category: habit.category || 'Personal Growth',
      description: habit.description || '',
      frequencyType: freqType,
      daysOfWeek: dow,
      daysPerWeek: habit.targetFrequency?.daysPerWeek || dow.length || 3,
      reminderTime: habit.reminderTime || '',
    });
    setModalOpen(true);
  };

  const toggleFormWeekday = (idx) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(idx);
      const next = exists
        ? prev.daysOfWeek.filter((d) => d !== idx)
        : [...prev.daysOfWeek, idx].sort();
      const safe = next.length ? next : [idx];
      return { ...prev, daysOfWeek: safe, daysPerWeek: safe.length };
    });
  };

  const handleSaveHabit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter a habit name.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim(),
        reminderTime: form.reminderTime,
        year: viewYear,
        month: viewMonth,
        targetFrequency:
          form.frequencyType === 'weekly'
            ? {
                type: 'weekly',
                daysOfWeek: form.daysOfWeek,
                daysPerWeek: Number(form.daysPerWeek) || form.daysOfWeek.length || 3,
              }
            : {
                type: 'daily',
                daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
                daysPerWeek: 7,
              },
      };

      if (editingHabitId) {
        await api.put(`/habits/${editingHabitId}`, payload);
        showToast('Habit updated.');
      } else {
        await api.post('/habits', payload);
        showToast('Habit created.');
      }
      setModalOpen(false);
      setEditingHabitId(null);
      fetchHabits(viewYear, viewMonth);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save habit.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Cycle monthly grid cell: none -> done -> partial -> none
  const handleGridCellClick = async (habitId, dayNumber) => {
    const dateKey = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(
      dayNumber
    ).padStart(2, '0')}`;

    try {
      const { data } = await api.post(`/habits/${habitId}/completions`, {
        date: dateKey,
        cycle: true,
        year: viewYear,
        month: viewMonth,
      });
      setHabits((prev) =>
        prev.map((h) => (h._id === habitId ? data.data.habit : h))
      );
      if (data.data.summary) setSummary(data.data.summary);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update habit check-in.'), 'error');
    }
  };

  // Toggle weekly ritual day pill: none <-> done
  const handleWeeklyDayToggle = async (habitId, dateKey) => {
    try {
      const { data } = await api.post(`/habits/${habitId}/completions`, {
        date: dateKey,
        year: viewYear,
        month: viewMonth,
      });
      setHabits((prev) =>
        prev.map((h) => (h._id === habitId ? data.data.habit : h))
      );
      if (data.data.summary) setSummary(data.data.summary);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update weekly ritual.'), 'error');
    }
  };

  // Archive / Restore habit
  const handleArchiveToggle = async (habit) => {
    try {
      await api.put(`/habits/${habit._id}`, {
        isArchived: !habit.isArchived,
        year: viewYear,
        month: viewMonth,
      });
      showToast(habit.isArchived ? 'Habit restored to active.' : 'Habit archived.');
      fetchHabits(viewYear, viewMonth);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update habit status.'), 'error');
    }
  };

  // Delete habit
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/habits/${deleteTarget._id}`);
      setDeleteTarget(null);
      showToast('Habit deleted.');
      fetchHabits(viewYear, viewMonth);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete habit.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Derived data (100% calculated from real MongoDB records)
  const activeHabits = useMemo(() => habits.filter((h) => !h.isArchived), [habits]);
  const archivedHabits = useMemo(() => habits.filter((h) => h.isArchived), [habits]);
  const weeklyHabits = useMemo(
    () => activeHabits.filter((h) => h.targetFrequency?.type === 'weekly'),
    [activeHabits]
  );

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth - 1, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const weekRangeLabel = useMemo(() => getCurrentWeekRangeLabel(), []);

  // Compute dynamic monthly stats from active habits
  const stats = useMemo(() => {
    const totalPossible = activeHabits.length * daysInMonth;
    let totalDone = 0;
    let totalScore = 0;
    let bestStreak = 0;
    let bestStreakHabit = '—';
    let topHabit = null;
    let topRate = -1;

    for (const h of activeHabits) {
      totalDone += h.monthDoneDays || 0;
      const logs = h.monthLogs || {};
      for (let d = 1; d <= daysInMonth; d += 1) {
        if (logs[d] === 'done') totalScore += 1;
        else if (logs[d] === 'partial') totalScore += 0.5;
      }

      if (h.currentStreak > bestStreak || (bestStreakHabit === '—' && activeHabits.length > 0)) {
        bestStreak = h.currentStreak;
        bestStreakHabit = h.name;
      }

      const rate = h.monthCompletionRate ?? 0;
      if (rate > topRate) {
        topRate = rate;
        topHabit = h;
      }
    }

    const monthlyPct = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
    const todayDone = summary?.completedTodayCount ?? activeHabits.filter((h) => h.completedToday).length;
    const todayPct =
      activeHabits.length > 0 ? Math.round((todayDone / activeHabits.length) * 100) : 0;

    return {
      totalDone,
      totalPossible,
      monthlyPct,
      todayDone,
      todayPct,
      bestStreak,
      bestStreakHabit,
      topHabit,
    };
  }, [activeHabits, daysInMonth, summary]);

  const dayNumbers = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );

  const isCurrentMonthView = viewYear === todayYear && viewMonth === todayMonth;

  return (
    <div
      className="max-w-6xl mx-auto flex flex-col gap-7 text-[#2B181C]"
      style={{ fontFamily: '"Raleway", "DM Sans", sans-serif' }}
    >
      {/* 1. PAGE HEADER */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6E5A4F]">
            CONSISTENCY &amp; RITUALS
          </span>
          <h1
            className="text-[28px] md:text-[36px] leading-tight font-semibold tracking-[-0.015em] text-[#2B181C]"
            style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
          >
            Habit Tracker
          </h1>
          <p className="text-sm text-[#6E5A4F]">
            Build meaningful daily routines and watch your consistency grow over time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month Navigation */}
          <div className="inline-flex items-center gap-1 bg-[#FFFDFA] border border-[#E6DBD0] rounded-xl px-1 h-10">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6E5A4F] hover:bg-[#F5EFE6] hover:text-[#2B181C] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-[13px] font-semibold text-[#2B181C] min-w-[130px] text-center tabular-nums">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6E5A4F] hover:bg-[#F5EFE6] hover:text-[#2B181C] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* + New Habit CTA */}
          <button
            type="button"
            onClick={() => openCreateModal('daily')}
            className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-[#4E1924] hover:bg-[#662835] text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Habit</span>
          </button>
        </div>
      </header>

      {/* 2. FOUR COMPACT STATISTICS CARDS */}
      <section aria-label="Monthly statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="h-full bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]">
            Monthly Completion
          </span>
          <div className="flex flex-col gap-0.5">
            <span
              className="text-[28px] leading-tight font-semibold text-[#2B181C] tabular-nums"
              style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            >
              {stats.monthlyPct}%
            </span>
            <span className="text-xs font-medium text-[#6E5A4F] tabular-nums">
              {stats.totalDone} of {stats.totalPossible} check-ins
            </span>
          </div>
        </article>

        <article className="h-full bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]">
            Today&apos;s Progress
          </span>
          <div className="flex flex-col gap-0.5">
            <span
              className="text-[28px] leading-tight font-semibold text-[#2B181C] tabular-nums"
              style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            >
              {stats.todayDone} / {activeHabits.length}
            </span>
            <span className="text-xs font-medium text-[#6E5A4F] tabular-nums">
              {activeHabits.length > 0
                ? `${stats.todayPct}% of active habits`
                : 'No active habits yet'}
            </span>
          </div>
        </article>

        <article className="h-full bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]">
            Current Best Streak
          </span>
          <div className="flex flex-col gap-0.5">
            <span
              className="text-[28px] leading-tight font-semibold text-[#2B181C] tabular-nums"
              style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            >
              {stats.bestStreak} {stats.bestStreak === 1 ? 'day' : 'days'}
            </span>
            <span className="text-xs font-medium text-[#6E5A4F] truncate">
              {stats.bestStreakHabit}
            </span>
          </div>
        </article>

        <article className="h-full bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]">
            Active Habits
          </span>
          <div className="flex flex-col gap-0.5">
            <span
              className="text-[28px] leading-tight font-semibold text-[#2B181C] tabular-nums"
              style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            >
              {activeHabits.length}
            </span>
            <span className="text-xs font-medium text-[#6E5A4F] tabular-nums">
              {archivedHabits.length} archived
            </span>
          </div>
        </article>
      </section>

      {/* 3. PRIMARY FOCAL POINT: MONTHLY HABIT-TRACKING GRID */}
      <section
        aria-label="Monthly habit-tracking grid"
        className="bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              className="text-[22px] leading-tight font-semibold text-[#2B181C]"
              style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            >
              Monthly Habit Grid
            </h2>
            <p className="text-xs font-medium text-[#6E5A4F] mt-0.5">
              Click any day to cycle completion: Completed, Partial, or Unlogged.
            </p>
          </div>

          {/* Palette-consistent Legend */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-[5px] bg-[#4E1924] inline-block" aria-hidden="true" />
              <span className="text-xs font-medium text-[#6E5A4F]">Done</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-[5px] bg-[#9B646D] inline-block" aria-hidden="true" />
              <span className="text-xs font-medium text-[#6E5A4F]">Partial</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded-[5px] bg-[#F5EFE6] border border-[#E6DBD0] inline-block"
                aria-hidden="true"
              />
              <span className="text-xs font-medium text-[#6E5A4F]">Missed</span>
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading monthly habit grid..." />
        ) : (
          <div className="overflow-x-auto pb-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E6DBD0]">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-[#FFFDFA] py-2.5 pr-4 min-w-[190px] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]"
                  >
                    Habit
                  </th>
                  {dayNumbers.map((d) => {
                    const isTodayCol = isCurrentMonthView && d === todayDay;
                    return (
                      <th
                        key={d}
                        scope="col"
                        className={`py-2.5 px-1 text-center text-xs tabular-nums ${
                          isTodayCol ? 'text-[#4E1924] font-semibold' : 'text-[#6E5A4F] font-medium'
                        }`}
                        style={{ fontFamily: '"Red Hat Mono", monospace' }}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                            isTodayCol ? 'bg-[#EFE2E4] text-[#4E1924]' : ''
                          }`}
                        >
                          {d}
                        </span>
                      </th>
                    );
                  })}
                  <th
                    scope="col"
                    className="py-2.5 pl-4 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]"
                  >
                    Rate
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6DBD0]/70">
                {activeHabits.length === 0 ? (
                  <tr>
                    <td
                      colSpan={daysInMonth + 2}
                      className="py-10 text-center text-sm text-[#6E5A4F]"
                    >
                      No active habits yet. Click <strong>+ New Habit</strong> to start tracking.
                    </td>
                  </tr>
                ) : (
                  activeHabits.map((h) => {
                    const logs = h.monthLogs || {};
                    return (
                      <tr key={h._id} className="group">
                        <td className="sticky left-0 z-10 bg-[#FFFDFA] py-2.5 pr-4">
                          <div className="flex flex-col">
                            <span
                              className="text-[15px] font-semibold text-[#2B181C] leading-snug"
                              style={{
                                fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif',
                              }}
                            >
                              {h.name}
                            </span>
                            <span className="text-xs font-medium text-[#6E5A4F]">
                              {h.category}
                            </span>
                          </div>
                        </td>

                        {dayNumbers.map((d) => {
                          const state = logs[d] || 'none';
                          let cellClasses =
                            'bg-[#F5EFE6] border border-[#E6DBD0] hover:border-[#4E1924]';
                          let statusText = 'Missed';
                          if (state === 'done') {
                            cellClasses =
                              'bg-[#4E1924] border border-[#4E1924] hover:bg-[#662835]';
                            statusText = 'Done';
                          } else if (state === 'partial') {
                            cellClasses =
                              'bg-[#9B646D] border border-[#9B646D] hover:opacity-90';
                            statusText = 'Partial';
                          }

                          return (
                            <td key={d} className="py-2 px-1 text-center">
                              <button
                                type="button"
                                onClick={() => handleGridCellClick(h._id, d)}
                                aria-label={`${h.name}, Day ${d}: ${statusText}`}
                                title={`${h.name} — ${monthLabel.split(' ')[0]} ${d}: ${statusText}`}
                                className={`w-6 h-6 rounded-[6px] transition-colors cursor-pointer ${cellClasses}`}
                              />
                            </td>
                          );
                        })}

                        <td
                          className="py-2.5 pl-4 text-right text-xs font-medium text-[#2B181C] tabular-nums"
                          style={{ fontFamily: '"Red Hat Mono", monospace' }}
                        >
                          {h.monthCompletionRate ?? 0}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. SECONDARY ROW: WEEKLY RITUALS (2 cols) + MONTHLY SUMMARY (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Weekly Rituals */}
        <section
          aria-label="Weekly habits"
          className="lg:col-span-2 h-full bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className="text-lg font-semibold text-[#2B181C]"
                style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
              >
                Weekly Rituals
              </h2>
              <p className="text-xs font-medium text-[#6E5A4F]">
                {weekRangeLabel} &middot; Low-frequency &amp; custom weekly habits
              </p>
            </div>
            <span className="shrink-0 px-3.5 py-1 rounded-full bg-[#EAE0D2] text-[#4A3B32] text-xs font-semibold">
              This Week
            </span>
          </div>

          {weeklyHabits.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 rounded-xl bg-[#F5EFE6]/70 border border-dashed border-[#E6DBD0]">
              <p className="text-sm font-medium text-[#2B181C]">No weekly rituals yet</p>
              <p className="text-xs text-[#6E5A4F] mt-1 mb-3 max-w-sm">
                Add a habit with a Weekly frequency (like 3× per week) to track low-frequency rituals here.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal('weekly')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4E1924] hover:bg-[#662835] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Weekly Ritual</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-[#E6DBD0]/70">
              {weeklyHabits.map((w) => {
                const weekLogs = w.currentWeekLogs || [];
                const doneThisWeek = weekLogs.filter((d) => d.completed).length;
                const target = w.targetFrequency?.daysPerWeek || 3;

                return (
                  <div
                    key={w._id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex flex-col">
                      <span
                        className="text-[15px] font-semibold text-[#2B181C]"
                        style={{
                          fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif',
                        }}
                      >
                        {w.name}
                      </span>
                      <span className="text-xs font-medium text-[#6E5A4F] tabular-nums">
                        {doneThisWeek} / {target} target this week
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {weekLogs.map((dayObj) => (
                        <button
                          key={dayObj.date}
                          type="button"
                          onClick={() => handleWeeklyDayToggle(w._id, dayObj.date)}
                          aria-label={`${w.name}, ${dayObj.label}: ${dayObj.completed ? 'Done' : 'Not done'}`}
                          className={`w-8 h-8 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                            dayObj.completed
                              ? 'bg-[#EFE2E4] border border-[#4E1924] text-[#4E1924]'
                              : 'bg-[#F5EFE6] border border-[#E6DBD0] text-[#6E5A4F] hover:border-[#4E1924]'
                          }`}
                        >
                          {dayObj.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Minimal Monthly Progress Summary */}
        <section
          aria-label="Monthly progress summary"
          className="h-full bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex flex-col gap-4">
            <h2
              className="text-lg font-semibold text-[#2B181C]"
              style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            >
              Monthly Summary
            </h2>

            <div className="p-4 rounded-xl bg-[#F5EFE6] border border-[#E6DBD0] flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5A4F]">
                Most Consistent Habit
              </span>
              <span
                className="text-lg font-semibold text-[#2B181C]"
                style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
              >
                {stats.topHabit ? stats.topHabit.name : 'No active habits'}
              </span>
              <span className="text-xs font-medium text-[#6E5A4F] tabular-nums">
                {stats.topHabit
                  ? `${stats.topHabit.monthCompletionRate ?? 0}% · ${stats.topHabit.monthDoneDays ?? 0} of ${daysInMonth} days`
                  : 'Add a habit to begin'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#2B181C]">
                Overall Monthly Consistency
              </span>
              <span
                className="text-[22px] font-semibold text-[#4E1924] tabular-nums"
                style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
              >
                {stats.monthlyPct}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#EAE0D2] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4E1924] transition-all duration-300"
                style={{ width: `${stats.monthlyPct}%` }}
              />
            </div>
            <p className="text-xs font-medium text-[#6E5A4F]">
              {activeHabits.length > 0
                ? `Steady rhythm across ${activeHabits.length} active ${
                    activeHabits.length === 1 ? 'habit' : 'habits'
                  }.`
                : 'Create your first habit to start tracking consistency.'}
            </p>
          </div>
        </section>
      </div>

      {/* 5. HABIT MANAGEMENT SECTION (ACTIVE & ARCHIVED TABS) */}
      <section
        aria-label="Habit management"
        className="bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E6DBD0]">
          <h2
            className="text-lg font-semibold text-[#2B181C]"
            style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
          >
            Manage Habits
          </h2>

          <div role="tablist" aria-label="Habit status" className="inline-flex items-center gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'active'}
              onClick={() => setActiveTab('active')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                activeTab === 'active'
                  ? 'bg-[#4E1924] text-white'
                  : 'bg-transparent text-[#6E5A4F] hover:bg-[#EAE0D2] hover:text-[#4A3B32]'
              }`}
            >
              Active ({activeHabits.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'archived'}
              onClick={() => setActiveTab('archived')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                activeTab === 'archived'
                  ? 'bg-[#4E1924] text-white'
                  : 'bg-transparent text-[#6E5A4F] hover:bg-[#EAE0D2] hover:text-[#4A3B32]'
              }`}
            >
              Archived ({archivedHabits.length})
            </button>
          </div>
        </div>

        <div className="flex flex-col divide-y divide-[#E6DBD0]/70">
          {(activeTab === 'active' ? activeHabits : archivedHabits).length === 0 ? (
            <p className="py-6 text-sm text-[#6E5A4F]">
              {activeTab === 'active' ? 'No active habits yet.' : 'No archived habits.'}
            </p>
          ) : (
            (activeTab === 'active' ? activeHabits : archivedHabits).map((h) => (
              <div
                key={h._id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-lg font-semibold text-[#2B181C]"
                      style={{
                        fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif',
                      }}
                    >
                      {h.name}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EAE0D2] text-[#4A3B32] text-xs font-semibold">
                      {h.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] border border-[#E6DBD0] text-[#6E5A4F] text-[11px] font-semibold">
                      {h.targetFrequency?.type === 'weekly'
                        ? `${h.targetFrequency.daysPerWeek}× / week`
                        : 'Daily'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6E5A4F]">
                    {h.description && <span>{h.description} &middot;</span>}
                    {h.reminderTime && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {h.reminderTime} &middot;
                      </span>
                    )}
                    <span>
                      {h.isArchived ? 'Archived' : `${h.currentStreak}d current streak`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(h)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6E5A4F] hover:text-[#2B181C] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchiveToggle(h)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6E5A4F] hover:text-[#2B181C] transition-colors cursor-pointer"
                  >
                    {h.isArchived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>Archive</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(h)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#93232C] hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* NEW / EDIT HABIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B181C]/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="habit-modal-title"
        >
          <form
            onSubmit={handleSaveHabit}
            className="bg-[#FFFDFA] border border-[#E6DBD0] rounded-2xl p-6 max-w-md w-full text-[#2B181C] shadow-xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="habit-modal-title"
                  className="text-[22px] font-semibold text-[#2B181C]"
                  style={{
                    fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif',
                  }}
                >
                  {editingHabitId ? 'Edit Habit' : 'New Habit'}
                </h2>
                <p className="text-xs font-medium text-[#6E5A4F] mt-0.5">
                  {editingHabitId
                    ? 'Update your habit title, category, frequency, or note.'
                    : 'Add a daily or weekly ritual to your tracker.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6E5A4F] hover:bg-[#F5EFE6] hover:text-[#2B181C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="habit-name-input" className="text-[13px] font-semibold text-[#2B181C]">
                  Habit Name *
                </label>
                <input
                  id="habit-name-input"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Read 10–20 pages"
                  className="w-full rounded-xl border border-[#E6DBD0] bg-[#FFFDFA] px-3.5 py-2 text-sm text-[#2B181C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="habit-category-input" className="text-[13px] font-semibold text-[#2B181C]">
                    Category
                  </label>
                  <select
                    id="habit-category-input"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-[#E6DBD0] bg-[#FFFDFA] px-3 py-2 text-sm text-[#2B181C]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="habit-reminder-input" className="text-[13px] font-semibold text-[#2B181C]">
                    Reminder (optional)
                  </label>
                  <input
                    id="habit-reminder-input"
                    type="time"
                    value={form.reminderTime}
                    onChange={(e) => setForm((p) => ({ ...p, reminderTime: e.target.value }))}
                    className="w-full rounded-xl border border-[#E6DBD0] bg-[#FFFDFA] px-3 py-2 text-sm text-[#2B181C]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-[#2B181C]">Frequency</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'daily', label: 'Daily' },
                    { key: 'weekly', label: 'Weekly / Custom' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          frequencyType: opt.key,
                          daysPerWeek: opt.key === 'daily' ? 7 : p.daysOfWeek.length || 3,
                        }))
                      }
                      className={`py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        form.frequencyType === opt.key
                          ? 'bg-[#4E1924] text-white border-[#4E1924]'
                          : 'bg-[#F5EFE6] text-[#6E5A4F] border-[#E6DBD0] hover:border-[#4E1924]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.frequencyType === 'weekly' && (
                <div className="flex flex-col gap-2 p-3 rounded-xl bg-[#F5EFE6] border border-[#E6DBD0]">
                  <span className="text-xs font-semibold text-[#2B181C]">
                    Target Days ({form.daysPerWeek}× per week)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((day) => {
                      const active = form.daysOfWeek.includes(day.idx);
                      return (
                        <button
                          key={day.idx}
                          type="button"
                          onClick={() => toggleFormWeekday(day.idx)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#4E1924] text-white border-[#4E1924]'
                              : 'bg-[#FFFDFA] text-[#6E5A4F] border-[#E6DBD0]'
                          }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label htmlFor="habit-note-input" className="text-[13px] font-semibold text-[#2B181C]">
                  Note (optional)
                </label>
                <input
                  id="habit-note-input"
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="e.g., 10 min breathwork after waking up"
                  className="w-full rounded-xl border border-[#E6DBD0] bg-[#FFFDFA] px-3.5 py-2 text-sm text-[#2B181C]"
                />
              </div>
            </div>

            <footer className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E6DBD0]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E6DBD0] text-[13px] font-semibold text-[#2B181C] hover:bg-[#F5EFE6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#4E1924] hover:bg-[#662835] text-white text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Habit'}
              </button>
            </footer>
          </form>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete habit?"
        message={`Permanently delete "${deleteTarget?.name}" and its monthly check-in history?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
