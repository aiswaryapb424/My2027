import {
  LayoutDashboard,
  Image as ImageIcon,
  CheckSquare,
  Flame,
  Wallet,
  Settings,
  Sparkles,
} from 'lucide-react';
import { BotanicalDivider } from '../../components/BotanicalAccent';

const MODULES = [
  {
    icon: LayoutDashboard,
    title: 'Dashboard',
    description:
      "Your calm daily overview. It brings together today's tasks, habit progress, current streak, monthly spending, your vision board preview, and a quick search across your workspace.",
  },
  {
    icon: ImageIcon,
    title: 'Vision Board',
    description:
      'Design your vision board in Canva or any creative tool, export it as PNG, JPG, or WEBP (up to 10 MB), and upload it here. You can replace or remove it at any time.',
  },
  {
    icon: CheckSquare,
    title: 'To-Do, Notes & Hydration',
    description:
      'Manage tasks with square checkboxes, priorities, and filters; keep private notes in the Personal Notepad; and log daily water intake with an editable glass goal.',
  },
  {
    icon: Flame,
    title: 'Habit Tracker',
    description:
      'Create daily or weekly habits, check them off each day, review 7-day and 30-day consistency, and build real streaks calculated directly from your saved completions.',
  },
  {
    icon: Wallet,
    title: 'Budget & Expenses',
    description:
      'Set a separate monthly budget for each month, record expenses by category, filter by month or category, and view category-wise charts alongside your remaining balance.',
  },
  {
    icon: Settings,
    title: 'Settings',
    description:
      'Update your display name, adjust your default daily water intake goal, choose your preferred currency (INR ₹ by default), or sign out securely.',
  },
];

export const HelpPage = () => {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#6A2931] font-medium">
          Guide &amp; About
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24] mt-1">
          Welcome to Elevate&apos;27
        </h1>
        <p className="text-sm text-[#6E585B] mt-2 leading-relaxed max-w-2xl">
          Elevate&apos;27 is your personal productivity and life-management sanctuary. Every
          task, note, habit, hydration log, vision board, and expense is saved privately to
          your account and stays in sync across the entire app.
        </p>
      </div>

      {/* Modules Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MODULES.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-2xl p-5 shadow-xs"
          >
            <div className="flex items-center gap-3 mb-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24]">
                <Icon className="w-4 h-4" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#531B24]">{title}</h2>
            </div>
            <p className="text-sm text-[#6E585B] leading-relaxed">{description}</p>
          </div>
        ))}
      </div>

      {/* Quick Getting Started */}
      <section className="bg-[#E7D8C3]/55 border border-[#C6B7A2] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#531B24]">
          <Sparkles className="w-4 h-4 text-[#6A2931]" />
          <h2 className="font-display text-2xl font-semibold">Quick Tips</h2>
        </div>

        <ul className="space-y-2.5 text-sm text-[#2D1418] list-disc pl-5">
          <li>
            <strong>Upload your Vision Board:</strong> Open <em>Vision Board</em>, click{' '}
            <strong>Upload Vision Board</strong>, preview your image, and click{' '}
            <strong>Save Vision Board</strong>.
          </li>
          <li>
            <strong>Sync tasks effortlessly:</strong> Checking off a task on the Dashboard
            immediately updates it on the To-Do page and recalculates your daily progress.
          </li>
          <li>
            <strong>Track habits accurately:</strong> Click <strong>Mark Done</strong> or any
            day in the 7-day strip to log or undo a completion.
          </li>
          <li>
            <strong>Stay on top of finances:</strong> Set a monthly budget on{' '}
            <em>Budget &amp; Expenses</em> so your Dashboard reflects both monthly spend and
            remaining balance.
          </li>
        </ul>

        <div className="pt-2 flex justify-center">
          <BotanicalDivider />
        </div>
      </section>
    </div>
  );
};
