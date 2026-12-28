import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Droplets,
  Leaf,
  ListChecks,
  Minus,
  NotebookPen,
  Pencil,
  Plus,
  Smile,
  Trash2,
  Check,
  X,
  BookmarkCheck,
} from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';

const MOODS = [
  { id: 'happy', emoji: '😊', label: 'Happy' },
  { id: 'calm', emoji: '😌', label: 'Calm' },
  { id: 'sad', emoji: '😔', label: 'Sad' },
  { id: 'stressed', emoji: '😫', label: 'Stressed' },
  { id: 'tired', emoji: '😴', label: 'Tired' },
  { id: 'excited', emoji: '🤩', label: 'Excited' },
  { id: 'okay', emoji: '😐', label: 'Okay' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_INTENTION = 'Small, unhurried steps count just as much as big milestones.';

const formatDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseDateKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatFullDate = (key) =>
  parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

const formatShortMonthDate = (key) =>
  parseDateKey(key).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

const formatTimeStamp = (iso) => {
  if (!iso) return 'Saved';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Saved';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

export const TodoPage = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const todayKey = formatDateKey(new Date());
  const nowInitial = new Date();

  // Calendar & selected date state
  const [viewYear, setViewYear] = useState(nowInitial.getFullYear());
  const [viewMonth, setViewMonth] = useState(nowInitial.getMonth()); // 0-indexed
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [calendarIndicators, setCalendarIndicators] = useState({});

  // Live digital clock state
  const [clockNow, setClockNow] = useState(() => new Date());

  // Tasks for selected date
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');

  // Journal, Mood & Daily Intention for selected date
  const [mood, setMood] = useState(null);
  const [journalText, setJournalText] = useState('');
  const [savedJournalText, setSavedJournalText] = useState('');
  const [journalSavedAt, setJournalSavedAt] = useState(null);
  const [isEditingJournal, setIsEditingJournal] = useState(true);
  const [savingJournal, setSavingJournal] = useState(false);

  const [intention, setIntention] = useState('');
  const [editingIntention, setEditingIntention] = useState(false);
  const [intentionInput, setIntentionInput] = useState('');
  const [savingIntention, setSavingIntention] = useState(false);

  // Water intake for selected date
  const [water, setWater] = useState({
    date: todayKey,
    glasses: 0,
    dailyGoal: user?.preferences?.dailyWaterGoal || 8,
  });
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(user?.preferences?.dailyWaterGoal || 8));
  const [updatingWater, setUpdatingWater] = useState(false);

  // Live clock tick every second
  useEffect(() => {
    const id = setInterval(() => setClockNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Fetch calendar indicators for visible month
  const fetchCalendarIndicators = useCallback(async (year, monthIndex) => {
    try {
      const { data } = await api.get(
        `/journal/calendar?year=${year}&month=${monthIndex + 1}`
      );
      setCalendarIndicators(data.data.indicators || {});
    } catch {
      // Silently fail indicator refresh to avoid noisy toasts
    }
  }, []);

  useEffect(() => {
    fetchCalendarIndicators(viewYear, viewMonth);
  }, [viewYear, viewMonth, fetchCalendarIndicators]);

  // Fetch all data for the selected date
  const fetchDayData = useCallback(
    async (dateKey) => {
      setLoadingTasks(true);
      setEditingTaskId(null);
      setEditingGoal(false);
      setEditingIntention(false);

      try {
        const [tasksRes, journalRes, waterRes] = await Promise.all([
          api.get(`/tasks?date=${dateKey}`),
          api.get(`/journal?date=${dateKey}`),
          api.get(`/water-intake?date=${dateKey}`),
        ]);

        setTasks(tasksRes.data.data.tasks || []);

        const entry = journalRes.data.data.entry || {};
        setMood(entry.mood || null);
        const jText = entry.journal || '';
        setJournalText(jText);
        setSavedJournalText(jText);
        setJournalSavedAt(entry.journalSavedAt || null);
        setIsEditingJournal(!jText.trim());
        setIntention(entry.intention || '');
        setIntentionInput(entry.intention || '');

        const wRec = waterRes.data.data.record || {
          date: dateKey,
          glasses: 0,
          dailyGoal: user?.preferences?.dailyWaterGoal || 8,
        };
        setWater(wRec);
        setGoalInput(String(wRec.dailyGoal));
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load data for this date.'), 'error');
      } finally {
        setLoadingTasks(false);
      }
    },
    [showToast, user?.preferences?.dailyWaterGoal]
  );

  useEffect(() => {
    fetchDayData(selectedKey);
  }, [selectedKey, fetchDayData]);

  // Refresh indicators helper when data changes
  const refreshIndicatorsIfInView = useCallback(() => {
    fetchCalendarIndicators(viewYear, viewMonth);
  }, [fetchCalendarIndicators, viewYear, viewMonth]);

  // --- TASK HANDLERS ---
  const handleAddTask = async (e) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;

    setAddingTask(true);
    try {
      const { data } = await api.post('/tasks', {
        title,
        dueDate: selectedKey,
        priority: 'Medium',
      });
      setTasks((prev) => [data.data.task, ...prev]);
      setNewTaskTitle('');
      refreshIndicatorsIfInView();
      showToast('Task added.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not add task.'), 'error');
    } finally {
      setAddingTask(false);
    }
  };

  const handleToggleTask = async (task) => {
    try {
      const { data } = await api.put(`/tasks/${task._id}`, {
        isCompleted: !task.isCompleted,
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data.data.task : t)));
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update task.'), 'error');
    }
  };

  const startEditTask = (task) => {
    setEditingTaskId(task._id);
    setEditingTaskTitle(task.title);
  };

  const handleSaveTaskEdit = async (taskId) => {
    const trimmed = editingTaskTitle.trim();
    if (!trimmed) {
      showToast('Task title cannot be empty.', 'error');
      return;
    }
    try {
      const { data } = await api.put(`/tasks/${taskId}`, { title: trimmed });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data.data.task : t)));
      setEditingTaskId(null);
      showToast('Task updated.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update task.'), 'error');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      refreshIndicatorsIfInView();
      showToast('Task removed.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete task.'), 'error');
    }
  };

  // --- CALENDAR HANDLERS ---
  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedKey(formatDateKey(now));
  };

  // --- MOOD HANDLERS ---
  const handleSelectMood = async (moodId) => {
    const previousMood = mood;
    setMood(moodId);
    try {
      await api.put('/journal', { date: selectedKey, mood: moodId });
      refreshIndicatorsIfInView();
    } catch (err) {
      setMood(previousMood);
      showToast(getErrorMessage(err, 'Could not save mood.'), 'error');
    }
  };

  // --- DAILY INTENTION HANDLERS ---
  const handleSaveIntention = async (e) => {
    e.preventDefault();
    setSavingIntention(true);
    try {
      const { data } = await api.put('/journal', {
        date: selectedKey,
        intention: intentionInput.trim(),
      });
      setIntention(data.data.entry.intention || '');
      setEditingIntention(false);
      refreshIndicatorsIfInView();
      showToast('Daily intention saved.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save daily intention.'), 'error');
    } finally {
      setSavingIntention(false);
    }
  };

  // --- WATER INTAKE HANDLERS ---
  const handleWaterUpdate = async (payload) => {
    setUpdatingWater(true);
    try {
      const { data } = await api.post('/water-intake', {
        date: selectedKey,
        ...payload,
      });
      setWater(data.data.record);
      refreshIndicatorsIfInView();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update water intake.'), 'error');
    } finally {
      setUpdatingWater(false);
    }
  };

  const handleSaveWaterGoal = async (e) => {
    e.preventDefault();
    const parsed = parseInt(goalInput, 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 30) {
      showToast('Daily goal must be between 1 and 30 glasses.', 'error');
      return;
    }
    setUpdatingWater(true);
    try {
      const { data } = await api.put('/water-intake', {
        date: selectedKey,
        dailyGoal: parsed,
      });
      setWater(data.data.record);
      setEditingGoal(false);
      if (user) {
        updateUser({
          ...user,
          preferences: { ...user.preferences, dailyWaterGoal: parsed },
        });
      }
      showToast('Daily hydration goal updated.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update hydration goal.'), 'error');
    } finally {
      setUpdatingWater(false);
    }
  };

  // --- JOURNAL HANDLERS ---
  const handleSaveJournal = async () => {
    setSavingJournal(true);
    try {
      const { data } = await api.put('/journal', {
        date: selectedKey,
        journal: journalText,
      });
      const entry = data.data.entry;
      setSavedJournalText(entry.journal || '');
      setJournalText(entry.journal || '');
      setJournalSavedAt(entry.journalSavedAt || null);
      setIsEditingJournal(!(entry.journal && entry.journal.trim()));
      refreshIndicatorsIfInView();
      showToast(entry.journal?.trim() ? 'Journal entry saved.' : 'Journal entry cleared.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save journal entry.'), 'error');
    } finally {
      setSavingJournal(false);
    }
  };

  // Derived values
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.isCompleted).length;
  const taskPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const waterPercent = Math.min(
    100,
    Math.round((water.glasses / Math.max(1, water.dailyGoal)) * 100)
  );
  const totalDropButtons = Math.min(20, Math.max(water.dailyGoal, water.glasses));

  // Clock formatting
  const rawHours = clockNow.getHours();
  const clockHours = String(rawHours % 12 || 12).padStart(2, '0');
  const clockMins = String(clockNow.getMinutes()).padStart(2, '0');
  const clockSecs = String(clockNow.getSeconds()).padStart(2, '0');
  const clockAmPm = rawHours >= 12 ? 'PM' : 'AM';
  const clockWeekday = clockNow.toLocaleDateString('en-US', { weekday: 'long' });
  const clockFullDate = clockNow.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const headerTodayDisplay = clockNow.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Calendar grid generation
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const monthYearLabel = firstOfMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const selectedMoodObj = mood ? MOODS.find((m) => m.id === mood) : null;

  const dateBadge =
    selectedKey === todayKey
      ? {
          label: 'Today',
          className: 'bg-[#531B24]/10 text-[#531B24]',
        }
      : selectedKey < todayKey
        ? {
            label: 'Past Entry',
            className: 'bg-[#FCF9F4] text-[#6B5A5B] border border-[#C6B7A2]',
          }
        : {
            label: 'Upcoming',
            className: 'bg-[#FCF9F4] text-[#531B24] border border-[#C6B7A2]',
          };

  return (
    <div
      className="max-w-6xl mx-auto flex flex-col gap-8 text-[#531B24]"
      style={{ fontFamily: '"Commissioner", "DM Sans", sans-serif' }}
    >
      {/* 1. PAGE HEADER */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E7D8C3]">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6B5A5B]">
              Daily Planner &amp; Journal
            </span>
            {/* Delicate botanical sprig */}
            <svg
              aria-hidden="true"
              className="w-4 h-4 text-[#531B24]/60"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M5 19C9 15 13 10 19 5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M10 14C8 11 9 8 12 7C13 10 12 13 10 14Z"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M14 10C17 9 19 10 19 13C16 13 14 12 14 10Z"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
          </div>
          <h1
            className="text-[30px] md:text-[40px] leading-[1.18] font-semibold tracking-[-0.015em] text-[#531B24]"
            style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
          >
            Your Day, Your Way.
          </h1>
          <p className="text-sm text-[#6B5A5B] max-w-2xl leading-relaxed">
            Make space for productivity, reflection and little moments of happiness.
          </p>
        </div>

        {/* Dynamic Today Date Pill */}
        <div className="inline-flex items-center gap-2.5 self-start md:self-auto px-4 py-2 rounded-full bg-[#FCF9F4] border border-[#E7D8C3] shadow-xs">
          <Calendar className="w-4 h-4 text-[#531B24]" aria-hidden="true" />
          <span
            className="text-xs font-medium text-[#531B24] tabular-nums"
            style={{ fontFamily: '"Spline Sans Mono", monospace' }}
          >
            {headerTodayDisplay}
          </span>
        </div>
      </header>

      {/* 2. TOP: PROMINENT FULL-WIDTH TASKS FOR THE DAY BOX */}
      <section aria-label="Tasks for the Day">
        <article className="bg-[#FCF9F4] text-[#531B24] border border-[#E7D8C3] rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col gap-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#E7D8C3] text-[#531B24] flex items-center justify-center shrink-0">
                <ListChecks className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  className="text-[26px] sm:text-[28px] leading-tight font-semibold text-[#531B24]"
                  style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                >
                  Tasks for the Day
                </h2>
                <p className="text-[13px] text-[#6B5A5B] tabular-nums">
                  {totalTasks === 0
                    ? '0 tasks for this date'
                    : `${completedTasks} of ${totalTasks} completed`}
                </p>
              </div>
            </div>

            <span
              className="px-3 py-1 rounded-full bg-[#E7D8C3] text-[#531B24] text-xs font-medium tabular-nums"
              style={{ fontFamily: '"Spline Sans Mono", monospace' }}
            >
              {taskPercent}%
            </span>
          </header>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-[#E7D8C3] overflow-hidden">
            <div
              className="h-full bg-[#531B24] rounded-full transition-all duration-300"
              style={{ width: `${taskPercent}%` }}
            />
          </div>

          {/* Add New Task Form */}
          <form
            onSubmit={handleAddTask}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder={`Add a task for ${formatShortMonthDate(selectedKey)}...`}
              aria-label="New task title"
              className="flex-1 min-w-0 rounded-lg border border-[#C6B7A2] bg-[#F3ECE2] text-[#531B24] placeholder:text-[#6B5A5B] px-3.5 py-2.5 text-sm focus:border-[#531B24]"
            />
            <button
              type="submit"
              disabled={addingTask || !newTaskTitle.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] px-4 py-2.5 text-sm font-medium transition-colors shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{addingTask ? 'Adding...' : 'Add Task'}</span>
            </button>
          </form>

          {/* Task List or Empty State */}
          {loadingTasks ? (
            <div className="py-6 text-center text-sm text-[#6B5A5B]">Loading tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center gap-2 py-8 px-4 rounded-xl border border-dashed border-[#C6B7A2] bg-[#F3ECE2]/50">
              <CheckCircle2 className="w-7 h-7 text-[#6B5A5B]" aria-hidden="true" />
              <p className="text-base font-semibold text-[#531B24]">No tasks planned yet</p>
              <p className="text-[13px] text-[#6B5A5B] max-w-xs">
                Add a gentle priority above to organize this day.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {tasks.map((task) => {
                const isEditing = editingTaskId === task._id;
                return (
                  <li
                    key={task._id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[#E7D8C3] bg-[#F3ECE2]/55 hover:bg-[#E7D8C3]/40 transition-colors"
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingTaskTitle}
                          onChange={(e) => setEditingTaskTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveTaskEdit(task._id);
                            if (e.key === 'Escape') setEditingTaskId(null);
                          }}
                          autoFocus
                          className="flex-1 min-w-0 rounded-lg border border-[#C6B7A2] bg-[#FCF9F4] px-3 py-1.5 text-sm text-[#531B24]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveTaskEdit(task._id)}
                          aria-label="Save task edit"
                          className="p-1.5 rounded-lg bg-[#531B24] text-[#F3ECE2] hover:bg-[#6A2931] cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          aria-label="Cancel task edit"
                          className="p-1.5 rounded-lg border border-[#C6B7A2] text-[#6B5A5B] hover:text-[#531B24] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={task.isCompleted}
                            onChange={() => handleToggleTask(task)}
                            aria-label={`Mark "${task.title}" as ${task.isCompleted ? 'incomplete' : 'completed'}`}
                            className="elevate-checkbox shrink-0"
                          />
                          <span
                            className={`text-sm break-words ${
                              task.isCompleted
                                ? 'text-[#6B5A5B] line-through'
                                : 'text-[#531B24]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </label>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditTask(task)}
                            aria-label={`Edit task: ${task.title}`}
                            className="text-[#6B5A5B] hover:text-[#531B24] p-1.5 rounded-lg hover:bg-[#E7D8C3]/60 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task._id)}
                            aria-label={`Remove task: ${task.title}`}
                            className="text-[#6B5A5B] hover:text-[#531B24] p-1.5 rounded-lg hover:bg-[#E7D8C3]/60 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      {/* 3. MIDDLE: MONTHLY CALENDAR (~70%) + DIGITAL CLOCK & DAILY INTENTION (~30%) */}
      <section aria-label="Calendar and Clock" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar (Left 8 cols) */}
        <article className="lg:col-span-8 bg-[#FCF9F4] text-[#531B24] border border-[#E7D8C3] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-5">
          {/* Calendar Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#E7D8C3] text-[#531B24] flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  className="text-[26px] sm:text-[28px] leading-tight font-semibold text-[#531B24]"
                  style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                >
                  {monthYearLabel}
                </h2>
                <p className="text-[13px] text-[#6B5A5B]">
                  Select any date to view or record your day
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleJumpToday}
                className="px-3 py-1.5 rounded-lg border border-[#E7D8C3] bg-[#F3ECE2] text-[#531B24] hover:bg-[#E7D8C3] text-xs font-semibold transition-colors cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E7D8C3] bg-[#FCF9F4] text-[#531B24] hover:bg-[#E7D8C3] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E7D8C3] bg-[#FCF9F4] text-[#531B24] hover:bg-[#E7D8C3] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center border-b border-[#E7D8C3] pb-2">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B5A5B] py-1"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="grid" aria-label="Monthly calendar">
            {Array.from({ length: startWeekday }).map((_, i) => (
              <div key={`blank-${i}`} className="min-h-[58px] sm:min-h-[68px]" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const isToday = key === todayKey;
              const isSelected = key === selectedKey;
              const indicator = calendarIndicators[key];
              const cellMood = indicator?.mood
                ? MOODS.find((m) => m.id === indicator.mood)
                : null;
              const hasSaved = Boolean(indicator?.hasEntry);

              let cellStyle =
                'bg-[#F3ECE2]/40 hover:bg-[#E7D8C3]/60 border border-transparent text-[#531B24]';
              if (isSelected && !isToday) {
                cellStyle = 'bg-[#E7D8C3] border-2 border-[#531B24] text-[#531B24] shadow-xs';
              } else if (isSelected && isToday) {
                cellStyle = 'bg-[#E7D8C3]/75 border-2 border-[#531B24] text-[#531B24] shadow-xs';
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  aria-label={formatFullDate(key)}
                  aria-pressed={isSelected}
                  className={`min-h-[58px] sm:min-h-[68px] rounded-xl p-1.5 flex flex-col items-center justify-between transition-colors cursor-pointer ${cellStyle}`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium tabular-nums ${
                      isToday ? 'bg-[#531B24] text-[#F3ECE2] text-xs font-semibold' : ''
                    }`}
                  >
                    {day}
                  </span>

                  <div className="h-4 flex items-center justify-center gap-1">
                    {cellMood ? (
                      <span className="text-[12px] leading-none" title={cellMood.label}>
                        {cellMood.emoji}
                      </span>
                    ) : hasSaved ? (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#6A2931]"
                        title="Saved entry"
                      />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7D8C3] text-[#6B5A5B] text-[13px]">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#531B24] inline-block" />
                <span>Today</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border-2 border-[#531B24] bg-[#E7D8C3] inline-block" />
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#6A2931] inline-block" />
                <span>Saved Entry</span>
              </div>
            </div>
            <span className="italic text-xs">Mood &amp; daily dots appear on saved dates</span>
          </div>
        </article>

        {/* Right Sidebar: Digital Clock + Daily Intention (Right 4 cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          {/* Compact Digital Clock Card */}
          <article className="bg-[#E7D8C3] text-[#531B24] border border-[#C6B7A2] rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-5 relative overflow-hidden">
            {/* Subtle corner botanical line */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -right-3 -bottom-3 w-28 h-28 text-[#531B24] opacity-10"
              viewBox="0 0 120 120"
              fill="none"
            >
              <path
                d="M15 105 C35 75, 60 50, 98 22"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M45 72 C30 62, 28 45, 38 36 C50 45, 54 58, 45 72 Z"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <path
                d="M68 48 C82 40, 96 44, 102 58 C88 64, 74 60, 68 48 Z"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>

            <div className="flex items-center justify-between gap-2 relative z-10">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#531B24]" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#531B24]/80">
                  Local Time
                </span>
              </div>
              <span className="w-2 h-2 rounded-full bg-[#531B24]" title="Live clock" />
            </div>

            <div className="flex items-center gap-2.5 relative z-10 py-2">
              <span
                className="text-[38px] sm:text-[42px] font-semibold text-[#531B24] tabular-nums leading-none"
                style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
              >
                {clockHours}:{clockMins}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#531B24]">
                  {clockAmPm}
                </span>
                <span
                  className="text-xs font-medium text-[#6B5A5B] tabular-nums"
                  style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                >
                  :{clockSecs}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#C6B7A2]/70 relative z-10 flex flex-col gap-0.5">
              <span
                className="text-[22px] font-semibold text-[#531B24] leading-tight"
                style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
              >
                {clockWeekday}
              </span>
              <span className="text-[13px] text-[#6B5A5B]">{clockFullDate}</span>
            </div>
          </article>

          {/* Daily Intention Card */}
          <div className="bg-[#FCF9F4] border border-[#E7D8C3] rounded-2xl p-5 flex flex-col gap-3 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Leaf className="w-5 h-5 text-[#531B24] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6B5A5B]">
                    Daily Intention
                  </span>
                  {!editingIntention && (
                    <p className="text-[13px] text-[#531B24] leading-relaxed">
                      {intention || DEFAULT_INTENTION}
                    </p>
                  )}
                </div>
              </div>
              {!editingIntention && (
                <button
                  type="button"
                  onClick={() => {
                    setIntentionInput(intention);
                    setEditingIntention(true);
                  }}
                  aria-label="Edit daily intention"
                  className="text-xs font-semibold text-[#6B5A5B] hover:text-[#531B24] underline shrink-0 cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>

            {editingIntention && (
              <form onSubmit={handleSaveIntention} className="flex flex-col gap-2.5">
                <textarea
                  rows={2}
                  maxLength={300}
                  value={intentionInput}
                  onChange={(e) => setIntentionInput(e.target.value)}
                  placeholder={DEFAULT_INTENTION}
                  className="w-full rounded-lg border border-[#C6B7A2] bg-[#F3ECE2] px-3 py-2 text-[13px] text-[#531B24] placeholder:text-[#6B5A5B] resize-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingIntention(false)}
                    className="px-3 py-1 rounded-lg border border-[#C6B7A2] text-xs font-medium text-[#6B5A5B] hover:text-[#531B24] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingIntention}
                    className="px-3 py-1 rounded-lg bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium disabled:opacity-60 cursor-pointer"
                  >
                    {savingIntention ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </aside>
      </section>

      {/* 4. BELOW: SELECTED DATE — DAILY REFLECTION SECTION (MOOD, HYDRATION, JOURNAL) */}
      <section aria-label="Your Day in a Snapshot" className="flex flex-col gap-6 pt-2">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7D8C3]">
          <div className="flex flex-col gap-1">
            <h2
              className="text-[26px] sm:text-[28px] leading-tight font-semibold text-[#531B24]"
              style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
            >
              Your Day in a Snapshot
            </h2>
            <p className="text-[13px] text-[#6B5A5B]">
              Showing mood, hydration, and personal journal notes for your selected date.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-[#E7D8C3] border border-[#C6B7A2]">
            <Calendar className="w-4 h-4 text-[#531B24]" aria-hidden="true" />
            <span className="text-sm font-medium text-[#531B24]">
              {formatFullDate(selectedKey)}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${dateBadge.className}`}>
              {dateBadge.label}
            </span>
          </div>
        </div>

        {/* Balanced Grid: Mood + Water side-by-side, Journal full-width below */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* A. Mood Tracker */}
          <article className="bg-[#FCF9F4] text-[#531B24] border border-[#E7D8C3] rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-5 h-full">
            <div className="flex flex-col gap-4">
              <header className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E7D8C3] text-[#531B24] flex items-center justify-center shrink-0">
                  <Smile className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    className="text-[22px] leading-tight font-semibold text-[#531B24]"
                    style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                  >
                    How are you feeling today?
                  </h3>
                  <p className="text-[13px] text-[#6B5A5B]">
                    Tap a mood to record it on your calendar
                  </p>
                </div>
              </header>

              {/* Mood Options Grid */}
              <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Daily mood">
                {MOODS.map((m) => {
                  const active = mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectMood(m.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#531B24] text-[#F3ECE2] border border-[#531B24] shadow-xs'
                          : 'bg-[#F3ECE2] text-[#531B24] border border-[#E7D8C3] hover:bg-[#E7D8C3]'
                      }`}
                    >
                      <span className="text-base leading-none" aria-hidden="true">
                        {m.emoji}
                      </span>
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E7D8C3] flex items-center justify-between gap-2">
              <span className="text-[13px] text-[#6B5A5B]">
                {selectedMoodObj
                  ? `Recorded mood: ${selectedMoodObj.label} ${selectedMoodObj.emoji}`
                  : 'No mood recorded for this date yet.'}
              </span>
              {selectedMoodObj && (
                <button
                  type="button"
                  onClick={() => handleSelectMood(null)}
                  className="text-xs font-semibold text-[#6B5A5B] hover:text-[#531B24] underline transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </article>

          {/* B. Water Intake Tracker */}
          <article className="bg-[#FCF9F4] text-[#531B24] border border-[#E7D8C3] rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4 h-full">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E7D8C3] text-[#531B24] flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    className="text-[22px] leading-tight font-semibold text-[#531B24]"
                    style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                  >
                    Stay Hydrated
                  </h3>
                  <p className="text-[13px] text-[#6B5A5B]">
                    {formatShortMonthDate(selectedKey)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setGoalInput(String(water.dailyGoal));
                  setEditingGoal((prev) => !prev);
                }}
                className="text-xs font-semibold text-[#531B24] hover:text-[#6A2931] underline transition-colors cursor-pointer"
              >
                Edit Goal
              </button>
            </header>

            {/* Inline Editable Goal Bar */}
            {editingGoal && (
              <form
                onSubmit={handleSaveWaterGoal}
                className="bg-[#F3ECE2] rounded-lg border border-[#C6B7A2] px-3 py-2 flex items-center justify-between gap-3"
              >
                <label htmlFor="water-goal-input" className="text-xs font-semibold text-[#531B24]">
                  Daily goal (glasses):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="water-goal-input"
                    type="number"
                    min={1}
                    max={30}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    className="w-16 rounded-lg border border-[#C6B7A2] bg-[#FCF9F4] text-[#531B24] px-2 py-1 text-xs text-center"
                    style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                  />
                  <button
                    type="submit"
                    disabled={updatingWater}
                    className="px-3 py-1 rounded-lg bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}

            {/* Soft Beige Inner Well */}
            <div className="bg-[#E7D8C3]/65 border border-[#E7D8C3] rounded-xl p-5 flex flex-col items-center gap-4">
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-[38px] md:text-[42px] font-semibold text-[#531B24] tabular-nums leading-none"
                  style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                >
                  {water.glasses}
                </span>
                <span
                  className="text-[22px] font-semibold text-[#6B5A5B] tabular-nums"
                  style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                >
                  / {water.dailyGoal}
                </span>
                <span className="text-[13px] text-[#6B5A5B] ml-1">glasses</span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2.5 rounded-full bg-[#FCF9F4] border border-[#E7D8C3] overflow-hidden">
                <div
                  className="h-full bg-[#531B24] rounded-full transition-all duration-300"
                  style={{ width: `${waterPercent}%` }}
                />
              </div>

              {/* Clickable Water Drop Indicators */}
              <div
                className="flex flex-wrap items-center justify-center gap-2"
                aria-label="Water glasses visual tracker"
              >
                {Array.from({ length: totalDropButtons }).map((_, i) => {
                  const count = i + 1;
                  const filled = count <= water.glasses;
                  return (
                    <button
                      key={count}
                      type="button"
                      disabled={updatingWater}
                      onClick={() => handleWaterUpdate({ glasses: count })}
                      aria-label={`Set water intake to ${count} glasses`}
                      className={`w-7 h-8 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                        filled
                          ? 'bg-[#531B24]/10 border-[#531B24] text-[#531B24]'
                          : 'bg-[#FCF9F4] border-[#C6B7A2] text-[#6B5A5B] hover:border-[#531B24]'
                      }`}
                    >
                      <Droplets
                        className="w-3.5 h-3.5"
                        fill={filled ? 'currentColor' : 'none'}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Encouraging Goal Message */}
              {water.glasses >= water.dailyGoal && (
                <p className="text-[13px] font-medium text-[#3F624D] text-center">
                  Goal reached! You nourished your body well today.
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={updatingWater || water.glasses <= 0}
                  onClick={() => handleWaterUpdate({ action: 'decrement' })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FCF9F4] text-[#531B24] border border-[#C6B7A2] px-3.5 py-2 text-sm font-medium hover:bg-[#F3ECE2] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  disabled={updatingWater}
                  onClick={() => handleWaterUpdate({ action: 'increment' })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>+1 Glass</span>
                </button>
              </div>
            </div>
          </article>

          {/* C. Daily Journal / Short Notes (Full-width diary card below) */}
          <article className="md:col-span-2 bg-[#FCF9F4] text-[#531B24] border border-[#E7D8C3] rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E7D8C3] text-[#531B24] flex items-center justify-center shrink-0">
                  <NotebookPen className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    className="text-[22px] leading-tight font-semibold text-[#531B24]"
                    style={{ fontFamily: '"Crimson Pro", "Cormorant Garamond", Georgia, serif' }}
                  >
                    A Little About Today...
                  </h3>
                  <p className="text-[13px] text-[#6B5A5B]">Private notes for this date</p>
                </div>
              </div>

              {!isEditingJournal && savedJournalText.trim() && (
                <button
                  type="button"
                  onClick={() => setIsEditingJournal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E7D8C3] bg-[#F3ECE2] text-[#531B24] hover:bg-[#E7D8C3] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
            </header>

            {isEditingJournal || !savedJournalText.trim() ? (
              <div className="flex flex-col gap-3">
                <textarea
                  rows={4}
                  value={journalText}
                  onChange={(e) => setJournalText(e.target.value)}
                  placeholder="What happened today? What made you smile? Anything you want to remember..."
                  className="w-full rounded-xl border border-[#E7D8C3] bg-[#F3ECE2]/70 text-[#531B24] placeholder:text-[#6B5A5B] p-4 text-sm leading-relaxed focus:border-[#531B24] resize-y"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[13px] text-[#6B5A5B]">
                    Write freely &mdash; saved per date
                  </span>
                  <div className="flex items-center gap-2">
                    {savedJournalText.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setJournalText(savedJournalText);
                          setIsEditingJournal(false);
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[#C6B7A2] text-sm font-medium text-[#6B5A5B] hover:text-[#531B24] cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingJournal}
                      onClick={handleSaveJournal}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      <span>{savingJournal ? 'Saving...' : 'Save Entry'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-4 bg-[#F3ECE2]/70 border border-[#E7D8C3] rounded-xl p-5">
                <p className="text-sm text-[#531B24] whitespace-pre-line leading-relaxed">
                  {savedJournalText}
                </p>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E7D8C3] text-[#6B5A5B]">
                  <span className="inline-flex items-center gap-1.5 text-[13px]">
                    <CheckCircle2 className="w-4 h-4 text-[#3F624D]" aria-hidden="true" />
                    <span>Saved to your journal</span>
                  </span>
                  <span
                    className="text-xs font-medium tabular-nums"
                    style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                  >
                    {formatTimeStamp(journalSavedAt)}
                  </span>
                </div>
              </div>
            )}
          </article>
        </div>
      </section>
    </div>
  );
};
