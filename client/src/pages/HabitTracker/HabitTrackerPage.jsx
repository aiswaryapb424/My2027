import { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  Plus,
  Check,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  X,
  Clock,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatShortDate } from '../../utils/formatters';

const CATEGORIES = [
  'Health & Fitness',
  'Mindfulness',
  'Productivity',
  'Learning',
  'Personal Growth',
  'Finance',
];

const WEEKDAYS = [
  { idx: 0, label: 'Sun' },
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
];

const emptyHabitForm = () => ({
  name: '',
  description: '',
  category: 'Personal Growth',
  frequencyType: 'daily',
  daysOfWeek: [1, 2, 3, 4, 5],
  reminderTime: '',
});

export const HabitTrackerPage = () => {
  const { showToast } = useToast();
  const [habits, setHabits] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active'); // 'active' | 'archived'

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyHabitForm());
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHabits = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/habits?includeArchived=true');
      setHabits(data.data.habits || []);
      setSummary(data.data.summary || null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load habits.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyHabitForm());
    setShowForm(true);
  };

  const openEdit = (habit) => {
    setEditingId(habit._id);
    setForm({
      name: habit.name,
      description: habit.description || '',
      category: habit.category || 'Personal Growth',
      frequencyType: habit.targetFrequency?.type || 'daily',
      daysOfWeek: habit.targetFrequency?.daysOfWeek || [1, 2, 3, 4, 5],
      reminderTime: habit.reminderTime || '',
    });
    setShowForm(true);
  };

  const toggleWeekday = (idx) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(idx);
      const next = exists
        ? prev.daysOfWeek.filter((d) => d !== idx)
        : [...prev.daysOfWeek, idx].sort();
      return { ...prev, daysOfWeek: next.length ? next : [idx] };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter a habit name.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        reminderTime: form.reminderTime,
        targetFrequency:
          form.frequencyType === 'weekly'
            ? {
                type: 'weekly',
                daysOfWeek: form.daysOfWeek,
                daysPerWeek: form.daysOfWeek.length,
              }
            : { type: 'daily', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], daysPerWeek: 7 },
      };

      if (editingId) {
        await api.put(`/habits/${editingId}`, payload);
        showToast('Habit updated.');
      } else {
        await api.post('/habits', payload);
        showToast('Habit created.');
      }
      setShowForm(false);
      setEditingId(null);
      fetchHabits();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save habit.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompletion = async (habitId, dateKey = undefined) => {
    try {
      const { data } = await api.post(`/habits/${habitId}/completions`, {
        ...(dateKey ? { date: dateKey } : {}),
      });
      setHabits((prev) =>
        prev.map((h) => (h._id === habitId ? data.data.habit : h))
      );
      if (data.data.summary) setSummary(data.data.summary);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update habit completion.'), 'error');
    }
  };

  const handleArchiveToggle = async (habit) => {
    try {
      await api.put(`/habits/${habit._id}`, { isArchived: !habit.isArchived });
      showToast(habit.isArchived ? 'Habit restored to active.' : 'Habit archived.');
      fetchHabits();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update habit.'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/habits/${deleteTarget._id}`);
      setDeleteTarget(null);
      showToast('Habit deleted.');
      fetchHabits();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete habit.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const activeHabits = habits.filter((h) => !h.isArchived);
  const archivedHabits = habits.filter((h) => h.isArchived);
  const visibleHabits = tab === 'active' ? activeHabits : archivedHabits;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#6A2931] font-medium">
            Consistency &amp; Rituals
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24] mt-1">
            Habit Tracker
          </h1>
          <p className="text-sm text-[#6E585B] mt-1">
            Build meaningful daily routines and watch your consistency grow over time.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#6E585B]">Completed Today</p>
          <p className="font-display text-3xl font-semibold text-[#531B24] mt-1">
            {summary?.totalActiveHabits
              ? `${summary.completedTodayCount} / ${summary.totalActiveHabits}`
              : '0 / 0'}
          </p>
          <p className="text-xs text-[#6E585B] mt-1">
            {summary?.todayProgressPercent !== null && summary?.todayProgressPercent !== undefined
              ? `${summary.todayProgressPercent}% of active habits`
              : 'No active habits yet'}
          </p>
        </div>

        <div className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#6E585B]">Current Streak</p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="font-display text-3xl font-semibold text-[#531B24]">
              {summary?.overallStreak || 0}
            </p>
            <span className="text-sm text-[#6E585B]">
              {summary?.overallStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="text-xs text-[#6E585B] mt-1">Consecutive days with a habit logged</p>
        </div>

        <div className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#6E585B]">Active Habits</p>
          <p className="font-display text-3xl font-semibold text-[#531B24] mt-1">
            {activeHabits.length}
          </p>
          <p className="text-xs text-[#6E585B] mt-1">
            {archivedHabits.length} archived
          </p>
        </div>
      </div>

      {/* Add / Edit Habit Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-[#FAF6F0] border border-[#C6B7A2] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#531B24]">
              {editingId ? 'Edit Habit' : 'Create a Habit'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#6E585B] hover:text-[#531B24] p-1"
              aria-label="Close habit form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Habit Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Morning Walk, Read 20 Pages"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Description (optional)
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Why does this habit matter to you?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Target Frequency
              </label>
              <div className="flex gap-2">
                {['daily', 'weekly'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, frequencyType: t }))}
                    className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      form.frequencyType === t
                        ? 'bg-[#531B24] text-[#F3ECE2] border-[#531B24]'
                        : 'bg-[#F3ECE2] text-[#6E585B] border-[#C6B7A2]'
                    }`}
                  >
                    {t === 'daily' ? 'Every Day' : 'Selected Days'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E585B] mb-1">
                Reminder Time (optional)
              </label>
              <input
                type="time"
                value={form.reminderTime}
                onChange={(e) => setForm((p) => ({ ...p, reminderTime: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm"
              />
            </div>

            {form.frequencyType === 'weekly' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6E585B] mb-1.5">
                  Choose Days of Week
                </label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((day) => {
                    const active = form.daysOfWeek.includes(day.idx);
                    return (
                      <button
                        key={day.idx}
                        type="button"
                        onClick={() => toggleWeekday(day.idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#6A2931] text-[#F3ECE2] border-[#531B24]'
                            : 'bg-[#F3ECE2] text-[#6E585B] border-[#C6B7A2]'
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-[#C6B7A2] text-[#531B24] hover:bg-[#E7D8C3]/50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-medium bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Update Habit' : 'Create Habit'}
            </button>
          </div>
        </form>
      )}

      {/* Active / Archived Tabs */}
      <div className="flex items-center gap-2 border-b border-[#C6B7A2]/60 pb-2">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            tab === 'active'
              ? 'bg-[#531B24] text-[#F3ECE2]'
              : 'text-[#6E585B] hover:bg-[#E7D8C3]/60'
          }`}
        >
          Active ({activeHabits.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('archived')}
          className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            tab === 'archived'
              ? 'bg-[#531B24] text-[#F3ECE2]'
              : 'text-[#6E585B] hover:bg-[#E7D8C3]/60'
          }`}
        >
          Archived ({archivedHabits.length})
        </button>
      </div>

      {/* Habits List */}
      {loading ? (
        <LoadingSpinner label="Loading habits..." />
      ) : visibleHabits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title={tab === 'active' ? 'No active habits yet' : 'No archived habits'}
          description={
            tab === 'active'
              ? 'Create your first daily or weekly habit to begin building streaks and tracking your consistency.'
              : 'Archived habits will appear here if you pause any routine.'
          }
          action={
            tab === 'active' && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#531B24] text-[#F3ECE2] text-xs font-medium hover:bg-[#6A2931] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Habit</span>
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleHabits.map((habit) => (
            <article
              key={habit._id}
              className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              {/* Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-2xl font-semibold text-[#531B24]">
                      {habit.name}
                    </h3>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E7D8C3] text-[#531B24] font-medium">
                      {habit.category}
                    </span>
                  </div>
                  {habit.description && (
                    <p className="text-xs text-[#6E585B] mt-1">{habit.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6E585B] mt-2">
                    <span>
                      {habit.targetFrequency?.type === 'weekly'
                        ? `${habit.targetFrequency.daysPerWeek} days / week`
                        : 'Daily'}
                    </span>
                    {habit.reminderTime && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#6A2931]" />
                        {habit.reminderTime}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-medium text-[#6A2931]">
                      <Flame className="w-3 h-3" />
                      {habit.currentStreak} day streak
                    </span>
                    <span>{habit.completionRate}% consistency</span>
                  </div>
                </div>

                {/* Today Check-in Button */}
                {!habit.isArchived && (
                  <button
                    type="button"
                    onClick={() => handleToggleCompletion(habit._id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      habit.completedToday
                        ? 'bg-[#531B24] text-[#F3ECE2] border-[#531B24]'
                        : 'bg-[#F3ECE2] text-[#531B24] border-[#6A2931] hover:bg-[#E7D8C3]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{habit.completedToday ? 'Done Today' : 'Mark Done'}</span>
                  </button>
                )}
              </div>

              {/* 7-Day Weekly History */}
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#6E585B] mb-2">
                  Last 7 Days
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {(habit.weeklyHistory || []).map((day) => (
                    <button
                      key={day.date}
                      type="button"
                      disabled={habit.isArchived}
                      onClick={() => handleToggleCompletion(habit._id, day.date)}
                      title={`${day.date} — ${day.completed ? 'Completed (click to undo)' : 'Click to mark complete'}`}
                      className={`flex flex-col items-center justify-center py-2 rounded-xl border text-[11px] transition-colors ${
                        day.completed
                          ? 'bg-[#6A2931] text-[#F3ECE2] border-[#531B24]'
                          : 'bg-[#F3ECE2] text-[#6E585B] border-[#C6B7A2]/70 hover:bg-[#E7D8C3]'
                      } ${habit.isArchived ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
                    >
                      <span className="font-medium">{formatShortDate(day.date)}</span>
                      <span className="mt-1 w-2 h-2 rounded-full bg-current opacity-80" />
                    </button>
                  ))}
                </div>
              </div>

              {/* 30-Day Monthly Consistency Strip */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-[#6E585B] mb-1.5">
                  <span className="uppercase tracking-wider">30-Day Consistency</span>
                  <span>{habit.monthlyCompletedCount || 0} / 30 days</span>
                </div>
                <div className="grid grid-cols-15 gap-1">
                  {(habit.monthlyHistory || []).map((day) => (
                    <span
                      key={day.date}
                      title={`${day.date}: ${day.completed ? 'Completed' : 'Not logged'}`}
                      className={`h-3 rounded-xs ${
                        day.completed ? 'bg-[#531B24]' : 'bg-[#E7D8C3]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#C6B7A2]/40">
                <button
                  type="button"
                  onClick={() => openEdit(habit)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleArchiveToggle(habit)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60 transition-colors cursor-pointer"
                >
                  {habit.isArchived ? (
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
                  onClick={() => setDeleteTarget(habit)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Habit"
        message={`Are you sure you want to delete "${deleteTarget?.name}" and all its completion records?`}
        confirmLabel="Delete Habit"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
