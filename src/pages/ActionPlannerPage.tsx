import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ActionPlan, LifepilotState, PriorityLevel } from '../types/lifepilot';
import { calculatePlanProgress, formatShortDate } from '../utils/decisionMath';
import { validateTaskInput } from '../utils/validation';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ActionPlanModal } from '../features/planning/ActionPlanModal';

interface ActionPlannerPageProps {
  state: LifepilotState;
  selectedPlanId: string | null;
  onSelectPlan: (planId: string | null) => void;
  onCreatePlan: (payload: {
    problemId: string;
    solutionId: string | null;
    title: string;
    objective: string;
    targetDate: string;
    initialMilestoneTitle?: string;
  }) => string;
  onUpdatePlanStatus: (planId: string, status: ActionPlan['status']) => void;
  onDeletePlan: (planId: string) => void;
  onAddMilestone: (planId: string, title: string, dueDate: string) => void;
  onDeleteMilestone: (milestoneId: string) => void;
  onAddTask: (payload: {
    planId: string;
    milestoneId: string | null;
    title: string;
    notes: string;
    priority: PriorityLevel;
    dueDate: string;
  }) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onNewProblem: () => void;
}

export function ActionPlannerPage({
  state,
  selectedPlanId,
  onSelectPlan,
  onCreatePlan,
  onUpdatePlanStatus,
  onDeletePlan,
  onAddMilestone,
  onDeleteMilestone,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onNewProblem,
}: ActionPlannerPageProps) {
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [confirmDeletePlan, setConfirmDeletePlan] = useState<ActionPlan | null>(null);
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<PriorityLevel>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskMilestoneId, setTaskMilestoneId] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'open' | 'completed'>('all');
  const [taskError, setTaskError] = useState<string | null>(null);

  const activePlan =
    state.actionPlans.find((p) => p.id === selectedPlanId) ?? state.actionPlans[0] ?? null;

  const planMilestones = useMemo(
    () =>
      activePlan
        ? state.milestones
            .filter((m) => m.planId === activePlan.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activePlan, state.milestones]
  );

  const planTasks = useMemo(
    () => (activePlan ? state.tasks.filter((t) => t.planId === activePlan.id) : []),
    [activePlan, state.tasks]
  );

  const visibleTasks = planTasks.filter((t) => {
    if (taskFilter === 'open') return !t.completed;
    if (taskFilter === 'completed') return t.completed;
    return true;
  });

  const progress = calculatePlanProgress(planTasks);

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan || !msTitle.trim()) return;
    onAddMilestone(activePlan.id, msTitle, msDate || activePlan.targetDate);
    setMsTitle('');
    setMsDate('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan) return;
    const validation = validateTaskInput({ title: taskTitle, dueDate: taskDueDate });
    if (!validation.valid) {
      setTaskError(Object.values(validation.errors)[0] ?? 'Check task details.');
      return;
    }
    onAddTask({
      planId: activePlan.id,
      milestoneId: taskMilestoneId || null,
      title: taskTitle,
      notes: '',
      priority: taskPriority,
      dueDate: taskDueDate || activePlan.targetDate,
    });
    setTaskTitle('');
    setTaskDueDate('');
    setTaskError(null);
  };

  if (state.problems.length === 0) {
    return (
      <EmptyState
        icon={<CheckSquare className="h-5 w-5" />}
        title="No problems or plans yet"
        description="Define a problem and make a decision first, then turn it into a structured execution plan."
        actionLabel="Create First Problem"
        onAction={onNewProblem}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--lp-text)]">
            Action Planner
          </h1>
          <p className="text-sm text-[var(--lp-text-muted)]">
            Turn decisions into milestones, prioritized tasks, deadlines, and measurable progress.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPlanModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg lp-gradient-brand px-4 py-2 text-xs md:text-sm font-medium text-white hover:opacity-95 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Action Plan</span>
        </button>
      </div>

      {state.actionPlans.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No action plans created"
          description="Convert one of your problems or decisions into a milestone-based plan to track real execution."
          actionLabel="Create Action Plan"
          onAction={() => setPlanModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Plans sidebar list */}
          <div className="lg:col-span-4 rounded-xl lp-surface overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--lp-border)] text-xs font-medium text-[var(--lp-text-muted)]">
              Action plans ({state.actionPlans.length})
            </div>
            <div className="divide-y divide-[var(--lp-border)]">
              {state.actionPlans.map((plan) => {
                const tasks = state.tasks.filter((t) => t.planId === plan.id);
                const stats = calculatePlanProgress(tasks);
                const selected = activePlan?.id === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => onSelectPlan(plan.id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      selected
                        ? 'bg-blue-600/10 dark:bg-blue-500/12'
                        : 'hover:bg-[var(--lp-surface-elevated)]/60'
                    }`}
                  >
                    <div
                      className={`text-sm font-medium ${
                        selected ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--lp-text)]'
                      }`}
                    >
                      {plan.title}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-[var(--lp-text-muted)]">
                      <span className="capitalize">{plan.status}</span>
                      <span className="font-mono tabular-nums">
                        {stats.completed}/{stats.total} · {stats.percentage}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--lp-surface-elevated)] overflow-hidden">
                      <div
                        className="h-full lp-gradient-brand transition-all duration-300"
                        style={{ width: `${stats.percentage}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Plan Details */}
          {activePlan && (
            <div className="lg:col-span-8 space-y-5">
              <div className="rounded-xl lp-surface p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-[var(--lp-text-muted)] font-mono tabular-nums">
                      Target {formatShortDate(activePlan.targetDate)} ·{' '}
                      <span className="capitalize font-sans">{activePlan.status}</span>
                    </div>
                    <h2 className="mt-1 text-xl font-bold text-[var(--lp-text)]">
                      {activePlan.title}
                    </h2>
                    {activePlan.objective && (
                      <p className="mt-1.5 text-sm text-[var(--lp-text-muted)]">
                        {activePlan.objective}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label="Action plan status"
                      value={activePlan.status}
                      onChange={(e) =>
                        onUpdatePlanStatus(activePlan.id, e.target.value as ActionPlan['status'])
                      }
                      className="rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--lp-text)]"
                    >
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (state.preferences.confirmDeletes) {
                          setConfirmDeletePlan(activePlan);
                        } else {
                          onDeletePlan(activePlan.id);
                        }
                      }}
                      aria-label={`Delete plan ${activePlan.title}`}
                      className="rounded-lg border border-[var(--lp-border)] p-1.5 text-[var(--lp-text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--lp-border)]">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[var(--lp-text-muted)]">Overall progress</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--lp-text)]">
                      {progress.percentage}% ({progress.completed} / {progress.total} tasks)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--lp-surface-elevated)] overflow-hidden">
                    <div
                      className="h-full lp-gradient-brand transition-all duration-300"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Tasks */}
              <div className="rounded-xl lp-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="text-base font-semibold text-[var(--lp-text)]">Tasks</h3>
                  <div className="flex items-center gap-1">
                    {(['all', 'open', 'completed'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTaskFilter(tab)}
                        className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                          taskFilter === tab
                            ? 'bg-blue-600 text-white'
                            : 'bg-[var(--lp-surface-elevated)] text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => {
                      setTaskTitle(e.target.value);
                      if (taskError) setTaskError(null);
                    }}
                    placeholder="Add next actionable task..."
                    aria-label="New task title"
                    className="sm:col-span-5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs text-[var(--lp-text)] lp-focus"
                  />
                  <select
                    aria-label="Task priority"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as PriorityLevel)}
                    className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2 py-2 text-xs text-[var(--lp-text)]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                  <select
                    aria-label="Task milestone"
                    value={taskMilestoneId}
                    onChange={(e) => setTaskMilestoneId(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2 py-2 text-xs text-[var(--lp-text)]"
                  >
                    <option value="">No milestone</option>
                    {planMilestones.map((ms) => (
                      <option key={ms.id} value={ms.id}>
                        {ms.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    aria-label="Task due date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2 py-2 font-mono text-[11px] text-[var(--lp-text)]"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-1 inline-flex items-center justify-center rounded-lg lp-gradient-brand px-2.5 py-2 text-xs font-medium text-white hover:opacity-95"
                  >
                    Add
                  </button>
                </form>
                {taskError && <p className="mb-3 text-xs text-rose-500">{taskError}</p>}

                {visibleTasks.length === 0 ? (
                  <p className="py-4 text-xs text-[var(--lp-text-muted)]">
                    No tasks match this filter yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--lp-border)]">
                    {visibleTasks.map((task) => {
                      const ms = planMilestones.find((m) => m.id === task.milestoneId);
                      return (
                        <li key={task.id} className="flex items-start justify-between gap-3 py-3">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                            className="flex items-start gap-3 text-left min-w-0 flex-1"
                          >
                            {task.completed ? (
                              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-500 mt-0.5" />
                            ) : (
                              <Circle className="h-4.5 w-4.5 shrink-0 text-[var(--lp-text-muted)] mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <div
                                className={`text-sm ${
                                  task.completed
                                    ? 'line-through text-[var(--lp-text-muted)]'
                                    : 'text-[var(--lp-text)] font-medium'
                                }`}
                              >
                                {task.title}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--lp-text-muted)]">
                                <span className="capitalize">{task.priority} priority</span>
                                {ms && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{ms.title}</span>
                                  </>
                                )}
                                {task.dueDate && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      Due {formatShortDate(task.dueDate)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete task ${task.title}`}
                            className="text-[var(--lp-text-muted)] hover:text-rose-500 p-1 shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Milestones */}
              <div className="rounded-xl lp-surface p-5">
                <h3 className="text-sm font-semibold text-[var(--lp-text)]">Milestones</h3>
                <form
                  onSubmit={handleAddMilestone}
                  className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2"
                >
                  <input
                    type="text"
                    value={msTitle}
                    onChange={(e) => setMsTitle(e.target.value)}
                    placeholder="Add milestone (e.g., Week 2 checkpoint)"
                    aria-label="New milestone title"
                    className="sm:col-span-7 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs text-[var(--lp-text)] lp-focus"
                  />
                  <input
                    type="date"
                    aria-label="Milestone target date"
                    value={msDate}
                    onChange={(e) => setMsDate(e.target.value)}
                    className="sm:col-span-3 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2.5 py-2 font-mono text-xs text-[var(--lp-text)]"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] px-3 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]"
                  >
                    Add
                  </button>
                </form>

                <div className="mt-4 space-y-2.5">
                  {planMilestones.length === 0 ? (
                    <p className="text-xs text-[var(--lp-text-muted)]">No milestones added yet.</p>
                  ) : (
                    planMilestones.map((ms) => {
                      const msTasks = planTasks.filter((t) => t.milestoneId === ms.id);
                      const msDone = msTasks.filter((t) => t.completed).length;
                      return (
                        <div
                          key={ms.id}
                          className="flex items-center justify-between gap-3 border-b border-[var(--lp-border)] pb-2.5 last:border-b-0 last:pb-0 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[var(--lp-text)]">{ms.title}</div>
                            <div className="text-xs text-[var(--lp-text-muted)] font-mono tabular-nums">
                              Target {formatShortDate(ms.dueDate)} · {msDone}/{msTasks.length} tasks done
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteMilestone(ms.id)}
                            aria-label={`Delete milestone ${ms.title}`}
                            className="text-[var(--lp-text-muted)] hover:text-rose-500 p-1 shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ActionPlanModal
        open={planModalOpen}
        problems={state.problems}
        solutions={state.solutions}
        onClose={() => setPlanModalOpen(false)}
        onCreate={(payload) => {
          const id = onCreatePlan(payload);
          onSelectPlan(id);
        }}
      />

      <ConfirmDialog
        open={Boolean(confirmDeletePlan)}
        title="Delete this action plan?"
        description={`Deleting "${confirmDeletePlan?.title ?? ''}" will also delete its milestones and tasks.`}
        confirmLabel="Delete Plan"
        onConfirm={() => {
          if (confirmDeletePlan) {
            onDeletePlan(confirmDeletePlan.id);
            onSelectPlan(null);
          }
        }}
        onCancel={() => setConfirmDeletePlan(null)}
      />
    </div>
  );
}
