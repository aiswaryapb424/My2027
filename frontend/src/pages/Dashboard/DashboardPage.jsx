import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Bell,
  CheckSquare,
  Flame,
  Wallet,
  Sparkles,
  Plus,
  Image as ImageIcon,
  Calendar,
  ArrowRight,
  Upload,
  FileText,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { BotanicalBranch, BotanicalDivider } from '../../components/BotanicalAccent';
import {
  formatCurrency,
  formatDateDisplay,
  getDailyQuote,
  getGreeting,
  getTodayInputDate,
} from '../../utils/formatters';

export const DashboardPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const quote = getDailyQuote();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Quick Add Task inline state
  const [addingTask, setAddingTask] = useState(false);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskPriority, setQuickTaskPriority] = useState('Medium');
  const [savingTask, setSavingTask] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);

  // Notification popover state
  const [notifOpen, setNotifOpen] = useState(false);

  const fetchSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/summary');
      setSummary(data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load dashboard summary.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  // Debounced live search across tasks, notes, and habits
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get(
          `/dashboard/search?q=${encodeURIComponent(trimmed)}`
        );
        setSearchResults(data.data);
      } catch {
        setSearchResults(null);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchResults(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleToggleTodayTask = async (task) => {
    try {
      await api.put(`/tasks/${task._id}`, { isCompleted: !task.isCompleted });
      fetchSummary();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update task.'), 'error');
    }
  };

  const handleQuickAddTask = async (e) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    setSavingTask(true);
    try {
      await api.post('/tasks', {
        title: quickTaskTitle.trim(),
        dueDate: getTodayInputDate(),
        priority: quickTaskPriority,
      });
      setQuickTaskTitle('');
      setAddingTask(false);
      showToast("Task added to Today's Plan.");
      fetchSummary();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not add task.'), 'error');
    } finally {
      setSavingTask(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Preparing your dashboard..." />;
  }

  const currency = summary?.currency || user?.preferences?.currency || 'INR';
  const cards = summary?.summaryCards;
  const todaysPlan = summary?.todaysPlan || [];
  const upcomingTasks = summary?.upcomingTasks || [];
  const visionBoard = summary?.visionBoard || null;
  const lifeAtAGlance = summary?.lifeAtAGlance || [];

  const initials = (user?.name || 'E')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const totalSearchHits = searchResults
    ? searchResults.tasks.length +
      searchResults.notes.length +
      searchResults.habits.length
    : 0;

  return (
    <div className="space-y-7">
      {/* A. TOP HEADER */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24]">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Friend'}
          </h1>
          <p className="text-sm text-[#6E585B] mt-0.5">
            Here is your calm overview for today. Focus on what matters most.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Replay Full-Screen Vision Welcome */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-vision-welcome'))}
            title="Open your full-screen Vision Board welcome view"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E7D8C3] hover:bg-[#531B24] hover:text-[#F3ECE2] border border-[#C6B7A2] text-xs font-medium text-[#531B24] transition-colors cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Vision Welcome</span>
          </button>

          {/* Search Bar */}
          <div ref={searchRef} className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#6E585B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, notes, habits..."
              aria-label="Search your tasks, notes, and habits"
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults(null);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E585B] hover:text-[#531B24]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Search Results Popover */}
            {searchQuery.trim() && (searching || searchResults) && (
              <div className="absolute right-0 left-0 mt-2 bg-[#FAF6F0] border border-[#C6B7A2] rounded-2xl shadow-xl z-30 p-3 max-h-80 overflow-y-auto">
                {searching ? (
                  <p className="text-xs text-[#6E585B] py-2 text-center">Searching...</p>
                ) : totalSearchHits === 0 ? (
                  <p className="text-xs text-[#6E585B] py-2 text-center">
                    No matching tasks, notes, or habits found.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {searchResults.tasks.length > 0 && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#6E585B] px-2 mb-1">
                          Tasks
                        </p>
                        {searchResults.tasks.map((t) => (
                          <Link
                            key={t._id}
                            to="/todo"
                            onClick={() => setSearchResults(null)}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#E7D8C3]/60 text-xs text-[#2D1418]"
                          >
                            <CheckSquare className="w-3.5 h-3.5 text-[#6A2931] shrink-0" />
                            <span className="truncate">{t.title}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.notes.length > 0 && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#6E585B] px-2 mb-1">
                          Notes
                        </p>
                        {searchResults.notes.map((n) => (
                          <Link
                            key={n._id}
                            to="/todo"
                            onClick={() => setSearchResults(null)}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#E7D8C3]/60 text-xs text-[#2D1418]"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#6A2931] shrink-0" />
                            <span className="truncate">{n.title}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.habits.length > 0 && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#6E585B] px-2 mb-1">
                          Habits
                        </p>
                        {searchResults.habits.map((h) => (
                          <Link
                            key={h._id}
                            to="/habits"
                            onClick={() => setSearchResults(null)}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#E7D8C3]/60 text-xs text-[#2D1418]"
                          >
                            <Flame className="w-3.5 h-3.5 text-[#6A2931] shrink-0" />
                            <span className="truncate">{h.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notifications Bell (honest empty state) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((p) => !p)}
              className="w-10 h-10 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] flex items-center justify-center text-[#531B24] hover:bg-[#E7D8C3]/70 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-[#FAF6F0] border border-[#C6B7A2] rounded-2xl shadow-lg p-4 z-30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#531B24] uppercase tracking-wider">
                    Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#6E585B] hover:text-[#531B24]"
                    aria-label="Close notifications"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#6E585B] py-3 text-center">
                  You&apos;re all caught up. No new notifications.
                </p>
              </div>
            )}
          </div>

          {/* Profile Avatar */}
          <Link
            to="/settings"
            title="Account Settings"
            className="hidden sm:flex w-10 h-10 rounded-xl bg-[#531B24] text-[#F3ECE2] font-semibold text-xs items-center justify-center hover:bg-[#6A2931] transition-colors"
          >
            {initials}
          </Link>
        </div>
      </header>

      {/* B. MOTIVATIONAL HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#531B24] via-[#6A2931] to-[#531B24] text-[#F3ECE2] px-6 sm:px-10 py-8 sm:py-10 shadow-sm">
        <BotanicalBranch className="w-52 h-52 text-[#E7D8C3]/15 absolute -right-4 -bottom-6 pointer-events-none" />
        <BotanicalBranch className="w-40 h-40 text-[#E7D8C3]/10 absolute -left-6 -top-8 rotate-180 pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-[#E7D8C3]/85 mb-2.5">
            <Sparkles className="w-3.5 h-3.5" />
            Daily Intention
          </span>
          <blockquote className="font-display text-2xl sm:text-3xl font-medium italic leading-snug text-[#F3ECE2]">
            &ldquo;{quote.text}&rdquo;
          </blockquote>
          <p className="text-xs text-[#C6B7A2] mt-3 tracking-wider uppercase">
            &mdash; {quote.attribution}
          </p>
        </div>
      </section>

      {/* C. FOUR SUMMARY CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* 1. Tasks Completed */}
        <Link
          to="/todo"
          className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 hover:border-[#6A2931]/60 transition-colors shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider text-[#6E585B] font-medium">
              Tasks Completed
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-3xl font-semibold text-[#531B24]">
            {cards?.tasksCompleted?.total > 0
              ? `${cards.tasksCompleted.completed} / ${cards.tasksCompleted.total}`
              : '0 / 0'}
          </p>
          <p className="text-xs text-[#6E585B] mt-1">
            {cards?.tasksCompleted?.percent !== null &&
            cards?.tasksCompleted?.percent !== undefined
              ? `${cards.tasksCompleted.percent}% completed today`
              : 'No tasks scheduled for today'}
          </p>
          {cards?.tasksCompleted?.percent !== null && (
            <div className="mt-3 h-1.5 rounded-full bg-[#E7D8C3] overflow-hidden">
              <div
                className="h-full bg-[#6A2931] rounded-full transition-all"
                style={{ width: `${cards.tasksCompleted.percent}%` }}
              />
            </div>
          )}
        </Link>

        {/* 2. Habit Progress */}
        <Link
          to="/habits"
          className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 hover:border-[#6A2931]/60 transition-colors shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider text-[#6E585B] font-medium">
              Habit Progress
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-3xl font-semibold text-[#531B24]">
            {cards?.habitProgress?.percent !== null &&
            cards?.habitProgress?.percent !== undefined
              ? `${cards.habitProgress.percent}%`
              : '—'}
          </p>
          <p className="text-xs text-[#6E585B] mt-1">
            {cards?.habitProgress?.totalActive > 0
              ? `${cards.habitProgress.completedToday} of ${cards.habitProgress.totalActive} habits done today`
              : 'Add habits to track progress'}
          </p>
          {cards?.habitProgress?.percent !== null && (
            <div className="mt-3 h-1.5 rounded-full bg-[#E7D8C3] overflow-hidden">
              <div
                className="h-full bg-[#6A2931] rounded-full transition-all"
                style={{ width: `${cards.habitProgress.percent}%` }}
              />
            </div>
          )}
        </Link>

        {/* 3. This Month's Spend */}
        <Link
          to="/budget-expenses"
          className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 hover:border-[#6A2931]/60 transition-colors shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider text-[#6E585B] font-medium">
              This Month&apos;s Spend
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-3xl font-semibold text-[#531B24]">
            {formatCurrency(cards?.monthlySpend?.spent || 0, currency)}
          </p>
          <p className="text-xs text-[#6E585B] mt-1">
            {cards?.monthlySpend?.budget !== null &&
            cards?.monthlySpend?.budget !== undefined
              ? cards.monthlySpend.remaining >= 0
                ? `${formatCurrency(cards.monthlySpend.remaining, currency)} remaining of budget`
                : `Over budget by ${formatCurrency(Math.abs(cards.monthlySpend.remaining), currency)}`
              : 'No monthly budget set yet'}
          </p>
        </Link>

        {/* 4. Current Streak */}
        <Link
          to="/habits"
          className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 hover:border-[#6A2931]/60 transition-colors shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider text-[#6E585B] font-medium">
              Current Streak
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <p className="font-display text-3xl font-semibold text-[#531B24]">
              {cards?.currentStreak?.days || 0}
            </p>
            <span className="text-sm text-[#6E585B]">
              {cards?.currentStreak?.days === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="text-xs text-[#6E585B] mt-1">
            {cards?.currentStreak?.hasHabits
              ? cards.currentStreak.days > 0
                ? 'Keep your daily momentum going'
                : 'Complete a habit today to start'
              : 'Create a habit to build a streak'}
          </p>
        </Link>
      </section>

      {/* D. MAIN DASHBOARD PANELS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Today's Plan + Your Life at a Glance */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Today's Plan */}
          <section className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                  Today&apos;s Plan
                </h2>
                <p className="text-xs text-[#6E585B]">
                  Tasks scheduled for today &middot; synced with To-Do
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingTask((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            </div>

            {addingTask && (
              <form
                onSubmit={handleQuickAddTask}
                className="mb-4 p-3.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  required
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  placeholder="Add a task for today..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                />
                <select
                  value={quickTaskPriority}
                  onChange={(e) => setQuickTaskPriority(e.target.value)}
                  aria-label="Task priority"
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-xs font-medium text-[#531B24]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <button
                  type="submit"
                  disabled={savingTask}
                  className="px-4 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium cursor-pointer"
                >
                  {savingTask ? 'Adding...' : 'Save'}
                </button>
              </form>
            )}

            {todaysPlan.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-2xl bg-[#F3ECE2]/60 border border-dashed border-[#C6B7A2]">
                <p className="text-sm font-medium text-[#531B24]">
                  No tasks scheduled for today yet
                </p>
                <p className="text-xs text-[#6E585B] mt-1">
                  Click Add Task above or visit your{' '}
                  <Link to="/todo" className="underline text-[#6A2931]">
                    To-Do page
                  </Link>{' '}
                  to plan your day.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {todaysPlan.map((task) => (
                  <li
                    key={task._id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#F3ECE2]/55 border border-[#C6B7A2]/50 hover:bg-[#E7D8C3]/40 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={task.isCompleted}
                      onChange={() => handleToggleTodayTask(task)}
                      aria-label={`Mark "${task.title}" as ${task.isCompleted ? 'incomplete' : 'completed'}`}
                      className="elevate-checkbox"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          task.isCompleted
                            ? 'line-through text-[#6E585B]'
                            : 'text-[#2D1418]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.dueTime && (
                        <p className="text-[11px] text-[#6E585B]">{task.dueTime}</p>
                      )}
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E7D8C3] text-[#531B24] font-medium shrink-0">
                      {task.priority}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 pt-3 border-t border-[#C6B7A2]/40 flex justify-end">
              <Link
                to="/todo"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6A2931] hover:text-[#531B24]"
              >
                <span>Open full To-Do workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>

          {/* 4. Your Life at a Glance */}
          <section className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
            <h2 className="font-display text-2xl font-semibold text-[#531B24] mb-1">
              Your Life at a Glance
            </h2>
            <p className="text-xs text-[#6E585B] mb-5">
              Calculated directly from your saved tasks, water intake, budget, and habits.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {lifeAtAGlance.map((area) => (
                <div
                  key={area.key}
                  className="p-4 rounded-2xl bg-[#F3ECE2]/65 border border-[#C6B7A2]/50"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold text-[#531B24]">
                      {area.label}
                    </span>
                    <span className="text-xs font-semibold text-[#6A2931]">
                      {area.progress !== null && area.progress !== undefined
                        ? `${area.progress}%`
                        : 'Not tracked'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E7D8C3] overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full transition-all ${
                        area.isOverBudget ? 'bg-[#531B24]' : 'bg-[#6A2931]'
                      }`}
                      style={{
                        width:
                          area.progress !== null && area.progress !== undefined
                            ? `${Math.min(100, area.progress)}%`
                            : '0%',
                      }}
                    />
                  </div>
                  <p className="text-xs text-[#6E585B]">{area.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): Vision Board Preview + Upcoming + Encouraging Card */}
        <div className="lg:col-span-5 space-y-6">
          {/* 2. Vision Board Preview */}
          <section className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                Vision Board
              </h2>
              <Link
                to="/vision-board"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6A2931] hover:text-[#531B24]"
              >
                <span>View Board</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {visionBoard?.imageUrl ? (
              <Link
                to="/vision-board"
                className="block rounded-2xl overflow-hidden bg-[#F3ECE2] border border-[#C6B7A2]/60 p-2 hover:border-[#6A2931]/60 transition-colors"
              >
                <img
                  src={visionBoard.imageUrl}
                  alt="Your Vision Board preview"
                  className="w-full h-52 object-contain rounded-xl"
                />
              </Link>
            ) : (
              <div className="py-8 px-4 text-center rounded-2xl bg-[#F3ECE2]/65 border border-dashed border-[#C6B7A2] flex flex-col items-center">
                <div className="w-10 h-10 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24] mb-3">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#531B24]">
                  No vision board uploaded yet
                </p>
                <p className="text-xs text-[#6E585B] mt-1 mb-4 max-w-xs">
                  Upload your custom vision board image so your goals stay in sight.
                </p>
                <Link
                  to="/vision-board"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Vision Board</span>
                </Link>
              </div>
            )}
          </section>

          {/* 3. Upcoming */}
          <section className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                Upcoming
              </h2>
              <Link
                to="/todo"
                className="text-xs font-medium text-[#6A2931] hover:text-[#531B24]"
              >
                View all
              </Link>
            </div>

            {upcomingTasks.length === 0 ? (
              <div className="py-7 px-4 text-center rounded-2xl bg-[#F3ECE2]/60 border border-dashed border-[#C6B7A2]">
                <p className="text-sm font-medium text-[#531B24]">Nothing upcoming yet</p>
                <p className="text-xs text-[#6E585B] mt-1">
                  Tasks you schedule for future dates will appear here automatically.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {upcomingTasks.map((task) => (
                  <li
                    key={task._id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F3ECE2]/60 border border-[#C6B7A2]/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2D1418] truncate">
                        {task.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#6E585B] mt-0.5">
                        <Calendar className="w-3 h-3 text-[#6A2931]" />
                        <span>
                          {formatDateDisplay(task.dueDate)}
                          {task.dueTime ? ` · ${task.dueTime}` : ''}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E7D8C3] text-[#531B24] shrink-0">
                      {task.priority}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 5. Encouraging Footer Card */}
          <section className="rounded-2xl bg-[#E7D8C3]/70 border border-[#C6B7A2] p-5 text-center">
            <p className="font-display text-xl italic font-medium text-[#531B24]">
              &ldquo;A little progress every day adds up to big results.&rdquo;
            </p>
            <div className="flex justify-center mt-2">
              <BotanicalDivider className="w-28 h-4 text-[#6A2931]/60" />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
