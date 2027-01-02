import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Image as ImageIcon,
  CheckSquare,
  Flame,
  Wallet,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../store/AuthContext';
import { useToast } from '../store/ToastContext';
import { BotanicalBranch } from './BotanicalAccent';
import { VisionBoardWelcome } from './VisionBoardWelcome';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/vision-board', label: 'Vision Board', icon: ImageIcon },
  { to: '/todo', label: 'To-Do', icon: CheckSquare },
  { to: '/habits', label: 'Habit Tracker', icon: Flame },
  { to: '/budget-expenses', label: 'Budget & Expenses', icon: Wallet },
];

const SECONDARY_ITEMS = [
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: HelpCircle },
];

export const AppLayout = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const workspaceRef = useRef(null);
  const hasVisitedNonDashboardRef = useRef(false);

  const isDashboard = location.pathname === '/dashboard';

  const scrollToWorkspace = useCallback(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (workspaceRef.current) {
      workspaceRef.current.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
    } else {
      window.scrollTo({
        top: window.innerHeight,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  }, []);

  // Position scroll cleanly on route changes
  useEffect(() => {
    if (!isDashboard) {
      hasVisitedNonDashboardRef.current = true;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    const params = new URLSearchParams(location.search);
    const pendingWelcome = sessionStorage.getItem('elevate27_welcome_pending') === '1';
    const forceWelcome =
      pendingWelcome ||
      Boolean(location.state?.showWelcome) ||
      params.get('welcome') === '1';

    if (pendingWelcome) {
      sessionStorage.removeItem('elevate27_welcome_pending');
    }

    if (forceWelcome || !hasVisitedNonDashboardRef.current) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (params.get('welcome') === '1') {
        navigate('/dashboard', { replace: true });
      }
    } else {
      window.requestAnimationFrame(() => {
        if (workspaceRef.current) {
          window.scrollTo({ top: workspaceRef.current.offsetTop, behavior: 'instant' });
        }
      });
    }
  }, [isDashboard, location.search, location.state, navigate]);

  // Smoothly scroll back up to Vision Welcome when clicked from Dashboard header
  useEffect(() => {
    const handleReopenWelcome = () => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    };
    window.addEventListener('open-vision-welcome', handleReopenWelcome);
    return () => window.removeEventListener('open-vision-welcome', handleReopenWelcome);
  }, []);

  const initials = (user?.name || 'E')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleLogout = async () => {
    await logout();
    showToast('You have been logged out.');
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (items) =>
    items.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
            isActive
              ? 'bg-[#6A2931] text-[#F3ECE2] shadow-sm'
              : 'text-[#E7D8C3]/85 hover:bg-[#6A2931]/55 hover:text-[#F3ECE2]'
          }`
        }
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        <span>{label}</span>
      </NavLink>
    ));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#531B24] text-[#F3ECE2] relative overflow-hidden">
      <BotanicalBranch className="w-40 h-40 text-[#C6B7A2]/10 absolute -bottom-4 -right-4 pointer-events-none" />

      <div className="px-6 pt-7 pb-6 border-b border-[#6A2931]/70">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#6A2931] border border-[#C6B7A2]/30 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#E7D8C3]" />
          </div>
          <span className="font-display text-2xl font-semibold tracking-wide text-[#F3ECE2]">
            Elevate&apos;27
          </span>
        </div>
        <p className="text-xs text-[#C6B7A2] mt-1.5 tracking-wide">
          Grow a little every day.
        </p>
      </div>

      <nav aria-label="Main Navigation" className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
        {renderNavLinks(NAV_ITEMS)}

        <div className="my-4 border-t border-[#6A2931]/70" />

        {renderNavLinks(SECONDARY_ITEMS)}
      </nav>

      <div className="p-4 border-t border-[#6A2931]/70 bg-[#46151D]/60 relative z-10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-[#E7D8C3] text-[#531B24] font-semibold text-sm flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#F3ECE2] truncate">{user?.name}</p>
            <p className="text-xs text-[#C6B7A2] truncate">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#E7D8C3] bg-[#6A2931]/70 hover:bg-[#6A2931] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3ECE2] text-[#2D1418]">
      {/* Unobstructed full-screen Vision Board Welcome smoothly revealed into Dashboard */}
      {isDashboard && <VisionBoardWelcome onScrollToWorkspace={scrollToWorkspace} />}

      <div
        id="workspace-shell"
        ref={workspaceRef}
        className={`relative z-20 min-h-screen flex bg-[#F3ECE2] text-[#2D1418] ${
          isDashboard
            ? 'shadow-[0_-24px_56px_rgba(45,20,24,0.14)] border-t border-[#C6B7A2]/60'
            : ''
        }`}
      >
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen shadow-md">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#2D1418]/50 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-50 w-72 max-w-[82vw] h-full shadow-2xl">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute top-5 right-4 z-50 text-[#E7D8C3] hover:text-white p-1.5 rounded-lg bg-[#6A2931]/60"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile Top Bar */}
          <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#531B24] text-[#F3ECE2] shadow-sm">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg hover:bg-[#6A2931] transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-xl font-semibold tracking-wide">
              Elevate&apos;27
            </span>
            <div className="w-8 h-8 rounded-full bg-[#E7D8C3] text-[#531B24] font-semibold text-xs flex items-center justify-center">
              {initials}
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
