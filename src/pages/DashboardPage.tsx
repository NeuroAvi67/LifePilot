import {
  ArrowRight,
  CheckSquare,
  Compass,
  GitCompareArrows,
  Lightbulb,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { LifepilotState, NavSection } from '../types/lifepilot';
import {
  WORKFLOW_STAGES,
  calculatePlanProgress,
  formatShortDate,
} from '../utils/decisionMath';
import { EmptyState } from '../components/EmptyState';

interface DashboardPageProps {
  state: LifepilotState;
  onNavigate: (section: NavSection, problemId?: string, planId?: string) => void;
  onNewProblem: () => void;
}

const CHART_COLORS = ['#3b82f6', '#7c3aed', '#0ea5e9', '#6366f1', '#10b981', '#8b5cf6'];

export function DashboardPage({ state, onNavigate, onNewProblem }: DashboardPageProps) {
  const isDark = state.preferences.theme === 'dark';
  const gridColor = isDark ? '#1e2c4a' : '#e2e8f0';
  const axisColor = isDark ? '#8fa0be' : '#526178';
  const tooltipBg = isDark ? '#0f1629' : '#ffffff';
  const tooltipBorder = isDark ? '#1e2c4a' : '#dce3f0';

  const activeProblems = state.problems.filter((p) => p.status !== 'improve');
  const activePlans = state.actionPlans.filter((ap) => ap.status === 'active');
  const decidedProblems = state.problems.filter((p) => Boolean(p.selectedSolutionId));
  const taskProgress = calculatePlanProgress(state.tasks);

  const stageData = WORKFLOW_STAGES.map((stage) => ({
    name: stage.label,
    count: state.problems.filter((p) => p.status === stage.id).length,
  }));

  const priorityData = [
    { name: 'Completed', value: taskProgress.completed, color: '#10b981' },
    {
      name: 'High / Critical',
      value: state.tasks.filter(
        (t) => !t.completed && (t.priority === 'high' || t.priority === 'critical')
      ).length,
      color: '#7c3aed',
    },
    {
      name: 'Standard',
      value: state.tasks.filter(
        (t) => !t.completed && (t.priority === 'medium' || t.priority === 'low')
      ).length,
      color: '#3b82f6',
    },
  ].filter((d) => d.value > 0);

  const recentDecisions = decidedProblems
    .slice()
    .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''))
    .slice(0, 4);

  if (state.problems.length === 0 && state.actionPlans.length === 0) {
    return (
      <div className="space-y-6">
        <section>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[var(--lp-text)]">
            Welcome to LIFEPILOT
          </h1>
          <p className="mt-1.5 text-sm text-[var(--lp-text-muted)] max-w-2xl">
            Move from unclear challenge to structured plan across six practical steps: Understand, Analyze, Explore, Decide, Execute, and Improve.
          </p>
        </section>
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="Your workspace is empty"
          description="Create your first problem to break down constraints, compare alternative solutions with weighted criteria, and turn the best choice into an actionable plan."
          actionLabel="Create First Problem"
          onAction={onNewProblem}
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header summary */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[var(--lp-text)]">
            Clear view of what matters next
          </h1>
          <p className="mt-1 text-sm text-[var(--lp-text-muted)]">
            {state.isSampleData
              ? 'Showing editable sample scenarios so you can explore the full workflow immediately.'
              : 'Live summary computed directly from your saved problems, decisions, and tasks.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('solutions')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] transition-colors whitespace-nowrap shrink-0"
          >
            <Lightbulb className="h-3.5 w-3.5 text-blue-500" />
            <span>Explore Solutions</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('decisions')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] transition-colors whitespace-nowrap shrink-0"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-violet-500" />
            <span>Decision Lab</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] transition-colors whitespace-nowrap shrink-0"
          >
            <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
            <span>Action Planner</span>
          </button>
        </div>
      </section>

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Workspace metrics">
        <div className="rounded-xl lp-surface p-5">
          <div className="text-xs font-medium text-[var(--lp-text-muted)]">Active problems</div>
          <div className="mt-2 font-mono text-2xl md:text-3xl font-semibold tabular-nums text-[var(--lp-text)]">
            {activeProblems.length}
          </div>
          <div className="mt-1 text-xs text-[var(--lp-text-muted)] tabular-nums">
            {state.problems.length} total tracked
          </div>
        </div>

        <div className="rounded-xl lp-surface p-5">
          <div className="text-xs font-medium text-[var(--lp-text-muted)]">Active action plans</div>
          <div className="mt-2 font-mono text-2xl md:text-3xl font-semibold tabular-nums text-[var(--lp-text)]">
            {activePlans.length}
          </div>
          <div className="mt-1 text-xs text-[var(--lp-text-muted)] tabular-nums">
            {state.actionPlans.filter((p) => p.status === 'completed').length} completed
          </div>
        </div>

        <div className="rounded-xl lp-surface p-5">
          <div className="text-xs font-medium text-[var(--lp-text-muted)]">Task completion</div>
          <div className="mt-2 font-mono text-2xl md:text-3xl font-semibold tabular-nums text-[var(--lp-text)]">
            {taskProgress.percentage}%
          </div>
          <div className="mt-1 text-xs text-[var(--lp-text-muted)] tabular-nums">
            {taskProgress.completed} of {taskProgress.total} done
          </div>
        </div>

        <div className="rounded-xl lp-surface p-5">
          <div className="text-xs font-medium text-[var(--lp-text-muted)]">Decisions recorded</div>
          <div className="mt-2 font-mono text-2xl md:text-3xl font-semibold tabular-nums text-[var(--lp-text)]">
            {decidedProblems.length}
          </div>
          <div className="mt-1 text-xs text-[var(--lp-text-muted)] tabular-nums">
            {state.outcomes.length} {state.outcomes.length === 1 ? 'outcome' : 'outcomes'} reviewed
          </div>
        </div>
      </section>

      {/* Visualization Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-xl lp-surface p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--lp-text)]">
                Problems by workflow stage
              </h2>
              <p className="text-xs text-[var(--lp-text-muted)]">
                Distribution across the six-step problem-solving pipeline
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('problems')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Manage all
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, (dataMax: number) => Math.max(2, dataMax)]}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(59,130,246,0.08)' : 'rgba(37,99,235,0.06)' }}
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 10,
                    fontSize: 12,
                    color: isDark ? '#eef2ff' : '#0f172a',
                  }}
                  itemStyle={{ color: isDark ? '#eef2ff' : '#0f172a' }}
                  labelStyle={{ color: isDark ? '#8fa0be' : '#526178' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48} isAnimationActive={false}>
                  {stageData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl lp-surface p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[var(--lp-text)]">
              Task execution breakdown
            </h2>
            <p className="text-xs text-[var(--lp-text-muted)]">
              Completed versus remaining action items by urgency
            </p>
          </div>
          {priorityData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-[var(--lp-text-muted)]">No tasks logged yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="mt-3 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open Action Planner
              </button>
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 items-center gap-4">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                      isAnimationActive={false}
                    >
                      {priorityData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        border: `1px solid ${tooltipBorder}`,
                        borderRadius: 10,
                        fontSize: 12,
                        color: isDark ? '#eef2ff' : '#0f172a',
                      }}
                      itemStyle={{ color: isDark ? '#eef2ff' : '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {priorityData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 text-[var(--lp-text-muted)]">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-mono text-sm font-medium tabular-nums text-[var(--lp-text)]">
                      {item.value}
                    </span>
                  </div>
                ))}
                <div className="pt-3 border-t border-[var(--lp-border)] flex items-center justify-between text-xs text-[var(--lp-text-muted)]">
                  <span>Overdue items</span>
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      taskProgress.overdue > 0 ? 'text-rose-500' : 'text-[var(--lp-text)]'
                    }`}
                  >
                    {taskProgress.overdue}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Active Problems & Recent Decisions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-xl lp-surface overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--lp-border)]">
            <h2 className="text-base font-semibold text-[var(--lp-text)]">Active problems</h2>
            <button
              type="button"
              onClick={onNewProblem}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add problem</span>
            </button>
          </div>
          {activeProblems.length === 0 ? (
            <div className="p-6 text-sm text-[var(--lp-text-muted)]">
              All current problems are in review stage. Add a new problem to start a fresh analysis.
            </div>
          ) : (
            <div className="divide-y divide-[var(--lp-border)]">
              {activeProblems.slice(0, 5).map((problem) => {
                const solCount = state.solutions.filter((s) => s.problemId === problem.id).length;
                const stageMeta = WORKFLOW_STAGES.find((s) => s.id === problem.status);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    onClick={() => onNavigate('problems', problem.id)}
                    className="w-full px-5 py-4 text-left hover:bg-[var(--lp-surface-elevated)]/60 transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--lp-text)] truncate">
                        {problem.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--lp-text-muted)]">
                        <span>{problem.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">Stage: {stageMeta?.label ?? problem.status}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{solCount} options</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{problem.priority} priority</span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--lp-text-muted)] mt-1" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl lp-surface overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--lp-border)]">
            <h2 className="text-base font-semibold text-[var(--lp-text)]">Recent decisions</h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              View history
            </button>
          </div>
          {recentDecisions.length === 0 ? (
            <div className="p-6 text-sm text-[var(--lp-text-muted)]">
              No final decisions recorded yet. Compare alternatives in Decision Lab to lock in your first choice.
            </div>
          ) : (
            <div className="divide-y divide-[var(--lp-border)]">
              {recentDecisions.map((problem) => {
                const chosen = state.solutions.find((s) => s.id === problem.selectedSolutionId);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    onClick={() => onNavigate('decisions', problem.id)}
                    className="w-full px-5 py-4 text-left hover:bg-[var(--lp-surface-elevated)]/60 transition-colors"
                  >
                    <div className="text-sm font-medium text-[var(--lp-text)] truncate">
                      {chosen?.title ?? 'Selected option'}
                    </div>
                    <div className="mt-1 text-xs text-[var(--lp-text-muted)] truncate">
                      For: {problem.title}
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] text-[var(--lp-text-muted)] tabular-nums">
                      Decided {formatShortDate(problem.decidedAt)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
