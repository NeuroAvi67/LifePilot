import { useState, type ReactNode } from 'react';
import {
  CheckSquare,
  Compass,
  GitCompareArrows,
  History,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import type { NavSection, UserProfile } from '../types/lifepilot';

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onNewProblem: () => void;
  user: UserProfile;
  problemCount: number;
  activePlanCount: number;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'problems', label: 'Problem Solver', icon: Compass },
  { id: 'solutions', label: 'Solution Explorer', icon: Lightbulb },
  { id: 'decisions', label: 'Decision Lab', icon: GitCompareArrows },
  { id: 'planner', label: 'Action Planner', icon: CheckSquare },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'problems', label: 'Problems', icon: Compass },
  { id: 'decisions', label: 'Decisions', icon: GitCompareArrows },
  { id: 'planner', label: 'Plans', icon: CheckSquare },
];

const SECTION_META: Record<NavSection, { title: string; breadcrumb: string }> = {
  dashboard: { title: 'Overview', breadcrumb: 'LIFEPILOT / Dashboard' },
  problems: { title: 'Problem Solver', breadcrumb: 'LIFEPILOT / Understand & Analyze' },
  solutions: { title: 'Solution Explorer', breadcrumb: 'LIFEPILOT / Explore' },
  decisions: { title: 'Decision Lab', breadcrumb: 'LIFEPILOT / Decide' },
  planner: { title: 'Action Planner', breadcrumb: 'LIFEPILOT / Execute' },
  history: { title: 'History & Outcomes', breadcrumb: 'LIFEPILOT / Improve' },
  settings: { title: 'Settings', breadcrumb: 'LIFEPILOT / Workspace' },
};

export function AppShell({
  activeSection,
  onNavigate,
  onNewProblem,
  user,
  problemCount,
  activePlanCount,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('') || 'LP';

  const handleNavClick = (section: NavSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[var(--lp-bg)] text-[var(--lp-text)] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[248px] md:shrink-0 md:flex-col md:sticky md:top-0 md:h-screen bg-[var(--lp-surface)] border-r border-[var(--lp-border)]">
        <div className="px-5 pt-6 pb-5 border-b border-[var(--lp-border)]">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left lp-focus rounded-lg"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg lp-gradient-brand text-white shrink-0">
              <Compass className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[var(--lp-text)] whitespace-nowrap">
              LIFEPILOT
            </span>
          </button>
          <p className="mt-2 text-xs text-[var(--lp-text-muted)]">
            Think clearly. Decide better.
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const count =
              item.id === 'problems'
                ? problemCount
                : item.id === 'planner'
                  ? activePlanCount
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lp-focus whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/12 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                    : 'text-[var(--lp-text-muted)] hover:bg-[var(--lp-surface-elevated)] hover:text-[var(--lp-text)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {count !== null && count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[var(--lp-text-muted)]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[var(--lp-border)] p-4">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            className="w-full flex items-center gap-3 rounded-lg p-2 text-left hover:bg-[var(--lp-surface-elevated)] transition-colors lp-focus"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg lp-elevated font-display text-xs font-semibold text-[var(--lp-text)] shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--lp-text)]">
                {user.fullName}
              </div>
              <div className="truncate text-xs text-[var(--lp-text-muted)]">
                {user.email}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-[var(--lp-surface)] border-r border-[var(--lp-border)] shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--lp-border)]">
              <span className="font-display text-lg font-bold tracking-tight text-[var(--lp-text)]">
                LIFEPILOT
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-[var(--lp-text-muted)] hover:bg-[var(--lp-surface-elevated)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600/12 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                        : 'text-[var(--lp-text-muted)] hover:bg-[var(--lp-surface-elevated)] hover:text-[var(--lp-text)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (52px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[var(--lp-bg)]/95 backdrop-blur-md border-b border-[var(--lp-border)] px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden rounded-lg p-2 -ml-1 text-[var(--lp-text-muted)] hover:bg-[var(--lp-surface-elevated)] hover:text-[var(--lp-text)] shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="hidden sm:block text-xs text-[var(--lp-text-muted)] truncate">
                {SECTION_META[activeSection].breadcrumb}
              </div>
              <div className="font-display text-sm md:text-base font-semibold text-[var(--lp-text)] truncate">
                {SECTION_META[activeSection].title}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNewProblem}
            className="inline-flex items-center gap-1.5 rounded-lg lp-gradient-brand px-3.5 py-2 text-xs md:text-sm font-medium text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 lp-focus"
          >
            <Plus className="h-4 w-4" />
            <span>New Problem</span>
          </button>
        </header>

        <main className="flex-1 px-4 py-5 pb-24 md:px-8 md:py-7 md:pb-10 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (58px -> combined sticky = 110px = 13% of 844px) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[58px] bg-[var(--lp-surface)]/95 backdrop-blur-md border-t border-[var(--lp-border)] grid grid-cols-5"
        aria-label="Quick navigation"
      >
        {MOBILE_PRIMARY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-[var(--lp-text-muted)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[68px]">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            activeSection === 'solutions' || activeSection === 'history' || activeSection === 'settings'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-[var(--lp-text-muted)]'
          }`}
        >
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
