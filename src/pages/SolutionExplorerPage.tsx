import { useState } from 'react';
import { ArrowRight, Edit3, Lightbulb, Plus, Trash2 } from 'lucide-react';
import type { LifepilotState, NavSection, Solution } from '../types/lifepilot';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SolutionModal } from '../features/problems/SolutionModal';

interface SolutionExplorerPageProps {
  state: LifepilotState;
  selectedProblemId: string | null;
  onSelectProblem: (problemId: string) => void;
  onAddSolution: (payload: {
    problemId: string;
    title: string;
    summary: string;
    advantages: string[];
    disadvantages: string[];
    requirements: string[];
    limitations: string[];
    estimatedEffort: 'low' | 'medium' | 'high';
    estimatedCost: string;
  }) => void;
  onUpdateSolution: (
    solutionId: string,
    patch: Partial<Omit<Solution, 'id' | 'problemId' | 'userId' | 'createdAt'>>
  ) => void;
  onDeleteSolution: (solutionId: string) => void;
  onNewProblem: () => void;
  onNavigate: (section: NavSection, problemId?: string) => void;
}

export function SolutionExplorerPage({
  state,
  selectedProblemId,
  onSelectProblem,
  onAddSolution,
  onUpdateSolution,
  onDeleteSolution,
  onNewProblem,
  onNavigate,
}: SolutionExplorerPageProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSolution, setEditingSolution] = useState<Solution | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Solution | null>(null);

  const activeProblem =
    state.problems.find((p) => p.id === selectedProblemId) ?? state.problems[0] ?? null;

  const solutions = activeProblem
    ? state.solutions.filter((s) => s.problemId === activeProblem.id)
    : [];

  if (!activeProblem) {
    return (
      <EmptyState
        icon={<Lightbulb className="h-5 w-5" />}
        title="Create a problem first"
        description="Solutions are tied to a specific problem so you can compare them directly against your goals and constraints."
        actionLabel="Create First Problem"
        onAction={onNewProblem}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--lp-text)]">
            Solution Explorer
          </h1>
          <p className="text-sm text-[var(--lp-text-muted)]">
            Organize multiple approaches, surface pros and cons, and check requirements before scoring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select problem to explore solutions"
            value={activeProblem.id}
            onChange={(e) => onSelectProblem(e.target.value)}
            className="rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3 py-2 text-sm text-[var(--lp-text)] max-w-xs"
          >
            {state.problems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setEditingSolution(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg lp-gradient-brand px-4 py-2 text-xs md:text-sm font-medium text-white hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Solution</span>
          </button>
        </div>
      </div>

      {/* Problem Context Strip */}
      <div className="rounded-xl lp-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-[var(--lp-text-muted)]">Desired outcome</div>
          <p className="mt-0.5 text-sm font-medium text-[var(--lp-text)]">
            {activeProblem.desiredOutcome}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('decisions', activeProblem.id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Compare in Decision Lab</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {solutions.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="h-5 w-5" />}
          title="No solutions added for this problem"
          description="Add at least two distinct alternatives so you can evaluate trade-offs objectively in Decision Lab."
          actionLabel="Add First Solution"
          onAction={() => {
            setEditingSolution(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {solutions.map((sol) => {
            const isSelected = activeProblem.selectedSolutionId === sol.id;
            return (
              <article
                key={sol.id}
                className={`rounded-xl lp-surface p-6 flex flex-col ${
                  isSelected ? 'ring-1 ring-blue-500/60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-[var(--lp-text-muted)]">
                      {isSelected ? 'Selected decision · ' : ''}
                      <span className="capitalize">{sol.estimatedEffort} effort</span>
                      <span aria-hidden="true"> · </span>
                      <span>{sol.estimatedCost}</span>
                    </div>
                    <h2 className="mt-1 text-lg font-semibold text-[var(--lp-text)]">
                      {sol.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSolution(sol);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit solution ${sol.title}`}
                      className="rounded-lg p-1.5 text-[var(--lp-text-muted)] hover:bg-[var(--lp-surface-elevated)] hover:text-[var(--lp-text)]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (state.preferences.confirmDeletes) {
                          setDeleteTarget(sol);
                        } else {
                          onDeleteSolution(sol.id);
                        }
                      }}
                      aria-label={`Delete solution ${sol.title}`}
                      className="rounded-lg p-1.5 text-[var(--lp-text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-[var(--lp-text-muted)]">
                  {sol.summary}
                </p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--lp-border)] text-xs">
                  <div>
                    <div className="font-semibold text-emerald-600 dark:text-emerald-400 mb-1.5">
                      Advantages
                    </div>
                    {sol.advantages.length === 0 ? (
                      <p className="text-[var(--lp-text-muted)]">None listed</p>
                    ) : (
                      <ul className="space-y-1 text-[var(--lp-text)]">
                        {sol.advantages.map((a) => (
                          <li key={a}>+ {a}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-rose-600 dark:text-rose-400 mb-1.5">
                      Disadvantages
                    </div>
                    {sol.disadvantages.length === 0 ? (
                      <p className="text-[var(--lp-text-muted)]">None listed</p>
                    ) : (
                      <ul className="space-y-1 text-[var(--lp-text)]">
                        {sol.disadvantages.map((d) => (
                          <li key={d}>− {d}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--lp-border)] text-xs">
                  <div>
                    <div className="font-medium text-[var(--lp-text-muted)] mb-1">
                      Requirements
                    </div>
                    {sol.requirements.length === 0 ? (
                      <p className="text-[var(--lp-text-muted)]">None listed</p>
                    ) : (
                      <ul className="space-y-1 text-[var(--lp-text)]">
                        {sol.requirements.map((r) => (
                          <li key={r}>• {r}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-[var(--lp-text-muted)] mb-1">
                      Limitations
                    </div>
                    {sol.limitations.length === 0 ? (
                      <p className="text-[var(--lp-text-muted)]">None listed</p>
                    ) : (
                      <ul className="space-y-1 text-[var(--lp-text)]">
                        {sol.limitations.map((l) => (
                          <li key={l}>• {l}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SolutionModal
        open={modalOpen}
        problemId={activeProblem.id}
        editingSolution={editingSolution}
        onClose={() => {
          setModalOpen(false);
          setEditingSolution(null);
        }}
        onCreate={onAddSolution}
        onUpdate={onUpdateSolution}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this solution?"
        description={`Removing "${deleteTarget?.title ?? ''}" will also clear its scores from the Decision Lab matrix.`}
        confirmLabel="Delete Solution"
        onConfirm={() => {
          if (deleteTarget) onDeleteSolution(deleteTarget.id);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
