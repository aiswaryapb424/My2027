import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Droplets,
  Minus,
  FileText,
  CheckSquare,
  Calendar,
  Save,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatDateDisplay, getTodayInputDate, toInputDate } from '../../utils/formatters';

const TASK_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
];

const PRIORITY_STYLES = {
  High: 'bg-[#531B24]/15 text-[#531B24] border-[#531B24]/30',
  Medium: 'bg-[#E7D8C3] text-[#6A2931] border-[#C6B7A2]',
  Low: 'bg-[#F3ECE2] text-[#6E585B] border-[#C6B7A2]',
};

const emptyTaskForm = () => ({
  title: '',
  description: '',
  dueDate: getTodayInputDate(),
  dueTime: '',
  priority: 'Medium',
  category: '',
});

export const TodoPage = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  // Tasks state
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState(emptyTaskForm());
  const [savingTask, setSavingTask] = useState(false);

  // Water intake state
  const [water, setWater] = useState({
    date: getTodayInputDate(),
    glasses: 0,
    dailyGoal: user?.preferences?.dailyWaterGoal || 8,
  });
  const [waterHistory, setWaterHistory] = useState([]);
  const [editingWaterGoal, setEditingWaterGoal] = useState(false);
  const [waterGoalInput, setWaterGoalInput] = useState(
    String(user?.preferences?.dailyWaterGoal || 8)
  );
  const [updatingWater, setUpdatingWater] = useState(false);

  // Notes state
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Confirm delete modal
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTasks = useCallback(async (activeFilter = filter) => {
    setLoadingTasks(true);
    try {
      const { data } = await api.get(`/tasks?filter=${activeFilter}`);
      setTasks(data.data.tasks || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load tasks.'), 'error');
    } finally {
      setLoadingTasks(false);
    }
  }, [filter, showToast]);

  const fetchWater = useCallback(async () => {
    try {
      const { data } = await api.get('/water-intake');
      setWater(data.data.record);
      setWaterHistory(data.data.history || []);
      setWaterGoalInput(String(data.data.record.dailyGoal));
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load water intake.'), 'error');
    }
  }, [showToast]);

  const fetchNotes = useCallback(async () => {
    setLoadingNotes(true);
    try {
      const { data } = await api.get('/notes');
      setNotes(data.data.notes || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load notes.'), 'error');
    } finally {
      setLoadingNotes(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTasks(filter);
  }, [filter, fetchTasks]);

  useEffect(() => {
    fetchWater();
    fetchNotes();
  }, [fetchWater, fetchNotes]);

  // Task handlers
  const openCreateTask = () => {
    setEditingTaskId(null);
    setTaskForm(emptyTaskForm());
    setShowTaskForm(true);
  };

  const openEditTask = (task) => {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title || '',
      description: task.description || '',
      dueDate: toInputDate(task.dueDate),
      dueTime: task.dueTime || '',
      priority: task.priority || 'Medium',
      category: task.category || '',
    });
    setShowTaskForm(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      showToast('Please enter a task title.', 'error');
      return;
    }

    setSavingTask(true);
    try {
      const payload = {
        ...taskForm,
        dueDate: taskForm.dueDate || null,
      };
      if (editingTaskId) {
        await api.put(`/tasks/${editingTaskId}`, payload);
        showToast('Task updated.');
      } else {
        await api.post('/tasks', payload);
        showToast('Task added.');
      }
      setShowTaskForm(false);
      setEditingTaskId(null);
      setTaskForm(emptyTaskForm());
      fetchTasks(filter);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save task.'), 'error');
    } finally {
      setSavingTask(false);
    }
  };

  const handleToggleTask = async (task) => {
    try {
      const { data } = await api.put(`/tasks/${task._id}`, {
        isCompleted: !task.isCompleted,
      });
      setTasks((prev) => {
        const updated = prev.map((t) => (t._id === task._id ? data.data.task : t));
        if (filter === 'upcoming' && data.data.task.isCompleted) {
          return updated.filter((t) => !t.isCompleted);
        }
        if (filter === 'completed' && !data.data.task.isCompleted) {
          return updated.filter((t) => t.isCompleted);
        }
        return updated;
      });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update task status.'), 'error');
    }
  };

  // Water handlers
  const handleWaterAction = async (action) => {
    setUpdatingWater(true);
    try {
      const { data } = await api.post('/water-intake', { action });
      setWater(data.data.record);
      fetchWater();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update water intake.'), 'error');
    } finally {
      setUpdatingWater(false);
    }
  };

  const handleSaveWaterGoal = async (e) => {
    e.preventDefault();
    const parsed = parseInt(waterGoalInput, 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 30) {
      showToast('Daily goal must be between 1 and 30 glasses.', 'error');
      return;
    }
    setUpdatingWater(true);
    try {
      const { data } = await api.put('/water-intake', { dailyGoal: parsed });
      setWater(data.data.record);
      setEditingWaterGoal(false);
      if (user) {
        updateUser({
          ...user,
          preferences: { ...user.preferences, dailyWaterGoal: parsed },
        });
      }
      showToast('Daily water goal updated.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update daily goal.'), 'error');
    } finally {
      setUpdatingWater(false);
    }
  };

  // Notes handlers
  const startNewNote = () => {
    setSelectedNoteId(null);
    setNoteTitle('');
    setNoteContent('');
  };

  const selectNote = (note) => {
    setSelectedNoteId(note._id);
    setNoteTitle(note.title);
    setNoteContent(note.content || '');
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteTitle.trim()) {
      showToast('Please enter a note title.', 'error');
      return;
    }
    setSavingNote(true);
    try {
      if (selectedNoteId) {
        const { data } = await api.put(`/notes/${selectedNoteId}`, {
          title: noteTitle.trim(),
          content: noteContent,
        });
        setNotes((prev) => prev.map((n) => (n._id === selectedNoteId ? data.data.note : n)));
        showToast('Note updated.');
      } else {
        const { data } = await api.post('/notes', {
          title: noteTitle.trim(),
          content: noteContent,
        });
        setNotes((prev) => [data.data.note, ...prev]);
        setSelectedNoteId(data.data.note._id);
        showToast('Note saved.');
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save note.'), 'error');
    } finally {
      setSavingNote(false);
    }
  };

  // Confirm delete handler
  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      if (confirmDelete.type === 'task') {
        await api.delete(`/tasks/${confirmDelete.id}`);
        setTasks((prev) => prev.filter((t) => t._id !== confirmDelete.id));
        showToast('Task deleted.');
      } else if (confirmDelete.type === 'note') {
        await api.delete(`/notes/${confirmDelete.id}`);
        setNotes((prev) => prev.filter((n) => n._id !== confirmDelete.id));
        if (selectedNoteId === confirmDelete.id) {
          startNewNote();
        }
        showToast('Note deleted.');
      }
      setConfirmDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete item.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const completedTasksCount = tasks.filter((t) => t.isCompleted).length;
  const totalTasksCount = tasks.length;
  const taskPercent =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const waterPercent =
    water.dailyGoal > 0 ? Math.min(100, Math.round((water.glasses / water.dailyGoal) * 100)) : 0;
  const waterGoalReached = water.glasses >= water.dailyGoal;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#6A2931] font-medium">
            Daily Workspace
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24] mt-1">
            To-Do, Notes &amp; Hydration
          </h1>
          <p className="text-sm text-[#6E585B] mt-1">
            Organise your tasks, capture personal thoughts, and stay hydrated throughout the day.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateTask}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      {/* Top Grid: Task Checklist (left 2 cols) + Water Intake (right 1 col) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* SECTION 1: TASK CHECKLIST */}
        <section className="xl:col-span-2 bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
                <CheckSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                  Task Checklist
                </h2>
                <p className="text-xs text-[#6E585B]">
                  {completedTasksCount} of {totalTasksCount} completed ({taskPercent}%)
                </p>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {TASK_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    filter === f.key
                      ? 'bg-[#531B24] text-[#F3ECE2]'
                      : 'bg-[#F3ECE2] text-[#6E585B] hover:bg-[#E7D8C3] hover:text-[#531B24]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Progress Bar */}
          {totalTasksCount > 0 && (
            <div className="mb-5">
              <div className="h-2 rounded-full bg-[#E7D8C3] overflow-hidden">
                <div
                  className="h-full bg-[#6A2931] rounded-full transition-all duration-300"
                  style={{ width: `${taskPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Add / Edit Task Form */}
          {showTaskForm && (
            <form
              onSubmit={handleSaveTask}
              className="mb-6 p-4 sm:p-5 rounded-2xl bg-[#F3ECE2] border border-[#C6B7A2] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold text-[#531B24]">
                  {editingTaskId ? 'Edit Task' : 'New Task'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTaskForm(false)}
                  className="text-[#6E585B] hover:text-[#531B24] p-1"
                  aria-label="Close task form"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#6E585B] mb-1">
                    Task Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={taskForm.title}
                    onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="What would you like to accomplish?"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#6E585B] mb-1">
                    Description (optional)
                  </label>
                  <input
                    type="text"
                    value={taskForm.description}
                    onChange={(e) => setTaskForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Add a brief note or context"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E585B] mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E585B] mb-1">
                    Time (optional)
                  </label>
                  <input
                    type="time"
                    value={taskForm.dueTime}
                    onChange={(e) => setTaskForm((p) => ({ ...p, dueTime: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E585B] mb-1">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E585B] mb-1">
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    value={taskForm.category}
                    onChange={(e) => setTaskForm((p) => ({ ...p, category: e.target.value }))}
                    placeholder="e.g. Work, Study, Personal"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#C6B7A2] text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTaskForm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium border border-[#C6B7A2] text-[#531B24] hover:bg-[#E7D8C3]/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTask}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] disabled:opacity-60 cursor-pointer"
                >
                  {savingTask ? 'Saving...' : editingTaskId ? 'Update Task' : 'Save Task'}
                </button>
              </div>
            </form>
          )}

          {/* Task List */}
          {loadingTasks ? (
            <LoadingSpinner label="Loading tasks..." />
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={
                filter === 'all' ? 'No tasks yet' : `No ${filter} tasks`
              }
              description="Add a task with a due date and priority to organise your day. Completed tasks sync immediately with your Dashboard."
              action={
                <button
                  type="button"
                  onClick={openCreateTask}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#531B24] text-[#F3ECE2] text-xs font-medium hover:bg-[#6A2931] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add your first task</span>
                </button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {tasks.map((task) => (
                <li
                  key={task._id}
                  className={`flex items-start gap-3.5 p-3.5 rounded-xl border transition-colors ${
                    task.isCompleted
                      ? 'bg-[#F3ECE2]/60 border-[#C6B7A2]/40'
                      : 'bg-[#F3ECE2]/35 border-[#C6B7A2]/70 hover:bg-[#E7D8C3]/35'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={task.isCompleted}
                    onChange={() => handleToggleTask(task)}
                    aria-label={`Mark "${task.title}" as ${task.isCompleted ? 'incomplete' : 'completed'}`}
                    className="elevate-checkbox mt-0.5"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          task.isCompleted
                            ? 'line-through text-[#6E585B]'
                            : 'text-[#2D1418]'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${
                          PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        {task.priority}
                      </span>
                      {task.category && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E7D8C3]/80 text-[#531B24]">
                          {task.category}
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-xs text-[#6E585B] mt-1">{task.description}</p>
                    )}

                    {task.dueDate && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#6E585B] mt-1.5">
                        <Calendar className="w-3 h-3 text-[#6A2931]" />
                        <span>
                          {formatDateDisplay(task.dueDate)}
                          {task.dueTime ? ` at ${task.dueTime}` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditTask(task)}
                      className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60 transition-colors"
                      aria-label={`Edit task ${task.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          type: 'task',
                          id: task._id,
                          title: 'Delete Task',
                          message: `Are you sure you want to delete "${task.title}"?`,
                        })
                      }
                      className="p-1.5 rounded-lg text-[#6E585B] hover:text-[#531B24] hover:bg-[#E7D8C3]/60 transition-colors"
                      aria-label={`Delete task ${task.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* SECTION 2: WATER INTAKE TRACKER */}
        <section className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
                  <Droplets className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                    Water Intake
                  </h2>
                  <p className="text-xs text-[#6E585B]">Today &middot; {water.date}</p>
                </div>
              </div>

              {!editingWaterGoal && (
                <button
                  type="button"
                  onClick={() => setEditingWaterGoal(true)}
                  className="text-xs font-medium text-[#6A2931] hover:text-[#531B24] underline underline-offset-2 cursor-pointer"
                >
                  Edit Goal
                </button>
              )}
            </div>

            {editingWaterGoal && (
              <form
                onSubmit={handleSaveWaterGoal}
                className="mb-4 p-3 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] flex items-center gap-2"
              >
                <label htmlFor="water-goal-input" className="text-xs text-[#6E585B] shrink-0">
                  Daily goal:
                </label>
                <input
                  id="water-goal-input"
                  type="number"
                  min={1}
                  max={30}
                  value={waterGoalInput}
                  onChange={(e) => setWaterGoalInput(e.target.value)}
                  className="w-16 px-2.5 py-1 rounded-lg bg-[#FAF6F0] border border-[#C6B7A2] text-sm text-center"
                />
                <span className="text-xs text-[#6E585B]">glasses</span>
                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="submit"
                    disabled={updatingWater}
                    className="p-1.5 rounded-lg bg-[#531B24] text-[#F3ECE2] hover:bg-[#6A2931]"
                    aria-label="Save daily water goal"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWaterGoal(false);
                      setWaterGoalInput(String(water.dailyGoal));
                    }}
                    className="p-1.5 rounded-lg border border-[#C6B7A2] text-[#6E585B]"
                    aria-label="Cancel editing water goal"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* Main Water Counter Card */}
            <div className="p-5 rounded-2xl bg-[#E7D8C3]/55 border border-[#C6B7A2]/60 text-center">
              <p className="font-display text-5xl font-semibold text-[#531B24]">
                {water.glasses}
                <span className="text-2xl text-[#6E585B] font-normal">
                  {' '}
                  / {water.dailyGoal}
                </span>
              </p>
              <p className="text-xs text-[#6E585B] mt-1">glasses today ({waterPercent}%)</p>

              {/* Progress bar */}
              <div className="mt-4 h-2.5 rounded-full bg-[#F3ECE2] overflow-hidden">
                <div
                  className="h-full bg-[#531B24] rounded-full transition-all duration-300"
                  style={{ width: `${waterPercent}%` }}
                />
              </div>

              {/* Glass indicators (capped visually at 12) */}
              <div className="flex flex-wrap justify-center gap-1.5 mt-4">
                {Array.from({ length: Math.min(water.dailyGoal, 12) }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-5 h-6 rounded-b-md rounded-t-xs border transition-colors ${
                      i < water.glasses
                        ? 'bg-[#6A2931] border-[#531B24]'
                        : 'bg-[#FAF6F0] border-[#C6B7A2]'
                    }`}
                  />
                ))}
              </div>

              {waterGoalReached && (
                <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#531B24] text-[#F3ECE2] text-xs font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-[#E7D8C3]" />
                  <span>Daily hydration goal reached!</span>
                </div>
              )}

              {/* Controls */}
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleWaterAction('decrement')}
                  disabled={updatingWater || water.glasses <= 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C6B7A2] bg-[#FAF6F0] text-xs font-medium text-[#531B24] hover:bg-[#F3ECE2] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleWaterAction('increment')}
                  disabled={updatingWater}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+1 Glass</span>
                </button>
              </div>
            </div>
          </div>

          {/* Recent Water History */}
          {waterHistory.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#C6B7A2]/50">
              <p className="text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-2.5">
                Recent Days
              </p>
              <div className="space-y-1.5">
                {waterHistory.slice(0, 4).map((entry) => (
                  <div
                    key={entry._id || entry.date}
                    className="flex items-center justify-between text-xs text-[#6E585B]"
                  >
                    <span>{entry.date}</span>
                    <span className="font-medium text-[#531B24]">
                      {entry.glasses} / {entry.dailyGoal} glasses
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* SECTION 3: PERSONAL NOTEPAD */}
      <section className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#531B24]">
                Personal Notepad
              </h2>
              <p className="text-xs text-[#6E585B]">
                Jot down reflections, reminders, and ideas privately.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={startNewNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C6B7A2] text-xs font-medium text-[#531B24] hover:bg-[#E7D8C3]/60 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Note</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Note Editor */}
          <form onSubmit={handleSaveNote} className="lg:col-span-7 space-y-3.5">
            <div>
              <label htmlFor="note-title" className="sr-only">
                Note Title
              </label>
              <input
                id="note-title"
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm font-medium text-[#2D1418] placeholder:text-[#6E585B]/60"
              />
            </div>
            <div>
              <label htmlFor="note-content" className="sr-only">
                Note Content
              </label>
              <textarea
                id="note-content"
                rows={7}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write your thoughts, meeting notes, or daily reflections here..."
                className="w-full px-4 py-3 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/60 resize-y leading-relaxed"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6E585B]">
                {selectedNoteId ? 'Editing saved note' : 'Drafting a new note'}
              </span>
              <button
                type="submit"
                disabled={savingNote}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingNote ? 'Saving...' : selectedNoteId ? 'Update Note' : 'Save Note'}</span>
              </button>
            </div>
          </form>

          {/* Saved Notes List */}
          <div className="lg:col-span-5">
            {loadingNotes ? (
              <LoadingSpinner label="Loading notes..." />
            ) : notes.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No saved notes yet"
                description="Write a note on the left and click Save Note to keep it here."
              />
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {notes.map((note) => (
                  <div
                    key={note._id}
                    onClick={() => selectNote(note)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      selectedNoteId === note._id
                        ? 'bg-[#E7D8C3]/80 border-[#6A2931]'
                        : 'bg-[#F3ECE2]/60 border-[#C6B7A2]/60 hover:bg-[#E7D8C3]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#531B24] truncate font-sans">
                        {note.title}
                      </h3>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete({
                            type: 'note',
                            id: note._id,
                            title: 'Delete Note',
                            message: `Are you sure you want to delete "${note.title}"?`,
                          });
                        }}
                        className="p-1 rounded-md text-[#6E585B] hover:text-[#531B24] hover:bg-[#FAF6F0]/70 shrink-0"
                        aria-label={`Delete note ${note.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {note.content && (
                      <p className="text-xs text-[#6E585B] line-clamp-2 mt-1 leading-relaxed">
                        {note.content}
                      </p>
                    )}
                    <p className="text-[11px] text-[#6E585B]/80 mt-2">
                      Updated {formatDateDisplay(note.updatedAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title || 'Confirm Delete'}
        message={confirmDelete?.message || ''}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
};
