import { useMemo, useState } from 'react';
import { History, Plus, Search } from 'lucide-react';
import type { LifepilotState, NavSection, OutcomeRecord, Problem } from '../types/lifepilot';
import { formatShortDate } from '../utils/decisionMath';
import { EmptyState } from '../components/EmptyState';
import { OutcomeModal } from '../components/OutcomeModal';

interface HistoryPageProps {
  state: LifepilotState;
  onSaveOutcome: (payload: {
    problemId: string;
    planId: string | null;
    rating: number;
    resultSummary: string;
    lessonsLearned: string;
    nextImprovement: string;
  }) => void;
  onNavigate: (section: NavSection, problemId?: string, planId?: string) => void;
  onNewProblem: () => void;
}

type HistoryTab = 'all' | 'problems' | 'decisions' | 'solutions' | 'plans' | 'outcomes';

export function HistoryPage({
  state,
  onSaveOutcome,
  onNavigate,
  onNewProblem,
}: HistoryPageProps) {
  const [tab, setTab] = useState<HistoryTab>('all');
  const [query, setQuery] = useState('');
  const [outcomeTarget, setOutcomeTarget] = useState<{
    problem: Problem;
    existing: OutcomeRecord | null;
    planId: string | null;
  } | null>(null);

  const q = query.trim().toLowerCase();

  const matchedProblems = useMemo(
    () =>
      state.problems.filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      ),
    [q, state.problems]
  );

  const matchedDecisions = useMemo(
    () => matchedProblems.filter((p) => Boolean(p.selectedSolutionId)),
    [matchedProblems]
  );

  const matchedSolutions = useMemo(
    () =>
      state.solutions.filter(
        (s) =>
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q)
      ),
    [q, state.solutions]
  );

  const completedPlans = useMemo(
    () =>
      state.actionPlans.filter(
        (ap) =>
          ap.status === 'completed' &&
          (!q || ap.title.toLowerCase().includes(q) || ap.objective.toLowerCase().includes(q))
      ),
    [q, state.actionPlans]
  );

  const matchedOutcomes = useMemo(
    () =>
      state.outcomes.filter(
        (o) =>
          !q ||
          o.resultSummary.toLowerCase().includes(q) ||
          o.lessonsLearned.toLowerCase().includes(q)
      ),
    [q, state.outcomes]
  );

  if (state.problems.length === 0) {
    return (
      <EmptyState
        icon={<History className="h-5 w-5" />}
        title="No history recorded yet"
        description="As you solve problems, lock in decisions, and complete action plans, your personal decision archive will grow here."
        actionLabel="Create First Problem"
        onAction={onNewProblem}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--lp-text)]">
          History & Outcomes
        </h1>
        <p className="text-sm text-[var(--lp-text-muted)]">
          Revisit past problems, saved solutions, decisions, completed plans, and recorded lessons.
        </p>
      </div>

      {/* Search & tabs */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lp-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search archive..."
            aria-label="Search history"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] pl-9 pr-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {(
            [
              ['all', 'All'],
              ['decisions', `Decisions (${matchedDecisions.length})`],
              ['outcomes', `Outcomes (${matchedOutcomes.length})`],
              ['problems', `Problems (${matchedProblems.length})`],
              ['solutions', `Solutions (${matchedSolutions.length})`],
              ['plans', `Completed Plans (${completedPlans.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Outcomes Section */}
      {(tab === 'all' || tab === 'outcomes') && (
        <section className="rounded-xl lp-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--lp-border)] flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--lp-text)]">
              Recorded outcomes & lessons
            </h2>
            {state.problems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const p = state.problems[0];
                  const existing = state.outcomes.find((o) => o.problemId === p.id) ?? null;
                  const plan = state.actionPlans.find((ap) => ap.problemId === p.id) ?? null;
                  setOutcomeTarget({ problem: p, existing, planId: plan?.id ?? null });
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log outcome</span>
              </button>
            )}
          </div>
          {matchedOutcomes.length === 0 ? (
            <p className="p-5 text-sm text-[var(--lp-text-muted)]">
              No outcomes logged yet. Evaluate a past decision to turn experience into repeatable insight.
            </p>
          ) : (
            <div className="divide-y divide-[var(--lp-border)]">
              {matchedOutcomes.map((out) => {
                const prob = state.problems.find((p) => p.id === out.problemId);
                return (
                  <div key={out.id} className="p-5 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-[var(--lp-text)]">
                          {prob?.title ?? 'Archived problem'}
                        </div>
                        <div className="text-xs text-[var(--lp-text-muted)] font-mono tabular-nums">
                          Rating {out.rating}/5 · Recorded {formatShortDate(out.recordedAt)}
                        </div>
                      </div>
                      {prob && (
                        <button
                          type="button"
                          onClick={() =>
                            setOutcomeTarget({ problem: prob, existing: out, planId: out.planId })
                          }
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-[var(--lp-text)]">{out.resultSummary}</p>
                    <p className="text-xs text-[var(--lp-text-muted)]">
                      <span className="font-medium text-[var(--lp-text)]">Lesson:</span>{' '}
                      {out.lessonsLearned}
                    </p>
                    {out.nextImprovement && (
                      <p className="text-xs text-[var(--lp-text-muted)]">
                        <span className="font-medium text-[var(--lp-text)]">Next improvement:</span>{' '}
                        {out.nextImprovement}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Past Decisions */}
      {(tab === 'all' || tab === 'decisions') && (
        <section className="rounded-xl lp-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--lp-border)]">
            <h2 className="text-base font-semibold text-[var(--lp-text)]">Past decisions</h2>
          </div>
          {matchedDecisions.length === 0 ? (
            <p className="p-5 text-sm text-[var(--lp-text-muted)]">No decisions found.</p>
          ) : (
            <div className="divide-y divide-[var(--lp-border)]">
              {matchedDecisions.map((p) => {
                const sol = state.solutions.find((s) => s.id === p.selectedSolutionId);
                const existingOutcome = state.outcomes.find((o) => o.problemId === p.id) ?? null;
                const linkedPlan = state.actionPlans.find((ap) => ap.problemId === p.id) ?? null;
                return (
                  <div
                    key={p.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--lp-text)]">
                        {sol?.title ?? 'Selected decision'}
                      </div>
                      <div className="text-xs text-[var(--lp-text-muted)] mt-0.5">
                        {p.title} · Decided {formatShortDate(p.decidedAt)}
                      </div>
                      {p.decisionRationale && (
                        <p className="mt-1.5 text-xs text-[var(--lp-text-muted)]">
                          {p.decisionRationale}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setOutcomeTarget({
                            problem: p,
                            existing: existingOutcome,
                            planId: linkedPlan?.id ?? null,
                          })
                        }
                        className="rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] whitespace-nowrap"
                      >
                        {existingOutcome ? 'Update Outcome' : 'Record Outcome'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('decisions', p.id)}
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Completed Action Plans */}
      {(tab === 'all' || tab === 'plans') && (
        <section className="rounded-xl lp-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--lp-border)]">
            <h2 className="text-base font-semibold text-[var(--lp-text)]">
              Completed action plans
            </h2>
          </div>
          {completedPlans.length === 0 ? (
            <p className="p-5 text-sm text-[var(--lp-text-muted)]">
              No completed action plans yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--lp-border)]">
              {completedPlans.map((ap) => (
                <button
                  key={ap.id}
                  type="button"
                  onClick={() => onNavigate('planner', ap.problemId, ap.id)}
                  className="w-full p-5 text-left hover:bg-[var(--lp-surface-elevated)]/60 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--lp-text)]">{ap.title}</div>
                    <div className="text-xs text-[var(--lp-text-muted)] mt-0.5">
                      Target {formatShortDate(ap.targetDate)} · {ap.objective}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    Review
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Problems & Saved Solutions when filtered */}
      {(tab === 'problems') && (
        <section className="rounded-xl lp-surface overflow-hidden divide-y divide-[var(--lp-border)]">
          {matchedProblems.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onNavigate('problems', p.id)}
              className="w-full p-5 text-left hover:bg-[var(--lp-surface-elevated)]/60 transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-medium text-[var(--lp-text)]">{p.title}</div>
                <div className="text-xs text-[var(--lp-text-muted)] mt-0.5">
                  {p.category} · Stage: {p.status} · Created {formatShortDate(p.createdAt)}
                </div>
              </div>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Open</span>
            </button>
          ))}
        </section>
      )}

      {(tab === 'solutions') && (
        <section className="rounded-xl lp-surface overflow-hidden divide-y divide-[var(--lp-border)]">
          {matchedSolutions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onNavigate('solutions', s.problemId)}
              className="w-full p-5 text-left hover:bg-[var(--lp-surface-elevated)]/60 transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-medium text-[var(--lp-text)]">{s.title}</div>
                <div className="text-xs text-[var(--lp-text-muted)] mt-0.5">
                  {s.estimatedEffort} effort · {s.estimatedCost}
                </div>
              </div>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400">View</span>
            </button>
          ))}
        </section>
      )}

      {outcomeTarget && (
        <OutcomeModal
          open={Boolean(outcomeTarget)}
          problemId={outcomeTarget.problem.id}
          problemTitle={outcomeTarget.problem.title}
          planId={outcomeTarget.planId}
          existing={outcomeTarget.existing}
          onClose={() => setOutcomeTarget(null)}
          onSave={onSaveOutcome}
        />
      )}
    </div>
  );
}
