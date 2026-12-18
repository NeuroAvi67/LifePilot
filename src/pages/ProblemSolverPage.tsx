import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Edit3,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ConstraintCategory,
  LifepilotState,
  NavSection,
  Problem,
  ProblemStatus,
} from '../types/lifepilot';
import {
  WORKFLOW_STAGES,
  buildDeterministicProblemAnalysis,
  formatShortDate,
  generateId,
} from '../utils/decisionMath';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ProblemSolverPageProps {
  state: LifepilotState;
  selectedProblemId: string | null;
  onSelectProblem: (problemId: string | null) => void;
  onNewProblem: () => void;
  onEditProblem: (problem: Problem) => void;
  onDeleteProblem: (problemId: string) => void;
  onUpdateProblem: (
    problemId: string,
    patch: Partial<
      Pick<
        Problem,
        'status' | 'components' | 'missingInformation'
      >
    >
  ) => void;
  onAddConstraint: (
    problemId: string,
    label: string,
    category: ConstraintCategory,
    severity: 'soft' | 'hard'
  ) => void;
  onDeleteConstraint: (constraintId: string) => void;
  onNavigate: (section: NavSection, problemId?: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface AiAnalysisResponse {
  summary: string;
  suggestedComponents: string[];
  missingQuestions: string[];
  potentialSolutions: string[];
}

export function ProblemSolverPage({
  state,
  selectedProblemId,
  onSelectProblem,
  onNewProblem,
  onEditProblem,
  onDeleteProblem,
  onUpdateProblem,
  onAddConstraint,
  onDeleteConstraint,
  onNavigate,
  onNotify,
}: ProblemSolverPageProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | ProblemStatus>('all');
  const [constraintLabel, setConstraintLabel] = useState('');
  const [constraintCategory, setConstraintCategory] = useState<ConstraintCategory>('budget');
  const [constraintSeverity, setConstraintSeverity] = useState<'soft' | 'hard'>('hard');
  const [componentLabel, setComponentLabel] = useState('');
  const [missingItem, setMissingItem] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiAnalysisResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const filteredProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.problems.filter((p) => {
      if (stageFilter !== 'all' && p.status !== stageFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [search, stageFilter, state.problems]);

  const activeProblem =
    state.problems.find((p) => p.id === selectedProblemId) ?? filteredProblems[0] ?? null;

  const activeConstraints = activeProblem
    ? state.constraints.filter((c) => c.problemId === activeProblem.id)
    : [];
  const activeSolutions = activeProblem
    ? state.solutions.filter((s) => s.problemId === activeProblem.id)
    : [];

  const analysis = activeProblem
    ? buildDeterministicProblemAnalysis(activeProblem, activeConstraints, activeSolutions)
    : null;

  const handleConstraintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem || !constraintLabel.trim()) return;
    onAddConstraint(activeProblem.id, constraintLabel, constraintCategory, constraintSeverity);
    setConstraintLabel('');
  };

  const handleAddComponent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem || !componentLabel.trim()) return;
    onUpdateProblem(activeProblem.id, {
      components: [
        ...activeProblem.components,
        { id: generateId('cmp'), label: componentLabel.trim(), notes: '', missingInfo: '' },
      ],
    });
    setComponentLabel('');
  };

  const handleAddMissingInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem || !missingItem.trim()) return;
    onUpdateProblem(activeProblem.id, {
      missingInformation: [...activeProblem.missingInformation, missingItem.trim()],
    });
    setMissingItem('');
  };

  const handleRunOptionalAi = async () => {
    if (!activeProblem) return;
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: activeProblem.title,
          description: activeProblem.description,
          desiredOutcome: activeProblem.desiredOutcome,
          constraints: activeConstraints.map((c) => `${c.severity}: ${c.label}`),
        }),
      });
      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errData.error ||
            'Optional server-side AI analysis is not available in this static hosting environment.'
        );
      }
      const data = (await response.json()) as AiAnalysisResponse;
      setAiResult(data);
      onNotify('AI suggestions received from server.');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'AI analysis endpoint is unavailable. Deterministic breakdown remains active.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  if (state.problems.length === 0) {
    return (
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title="No problems yet"
        description="Start by describing an everyday challenge, goal, or decision you want to think through clearly."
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
            Problem Solver
          </h1>
          <p className="text-sm text-[var(--lp-text-muted)]">
            Understand the challenge, break it into components, and identify constraints and gaps.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewProblem}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3.5 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add Problem</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lp-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems by title, details, or category..."
            aria-label="Search problems"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] pl-9 pr-3.5 py-2 text-sm text-[var(--lp-text)] placeholder:text-[var(--lp-text-muted)]/70 lp-focus"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              stageFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]'
            }`}
          >
            All ({state.problems.length})
          </button>
          {WORKFLOW_STAGES.map((stage) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => setStageFilter(stage.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                stageFilter === stage.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]'
              }`}
            >
              {stage.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Problem List */}
        <div className="lg:col-span-4 rounded-xl lp-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--lp-border)] text-xs font-medium text-[var(--lp-text-muted)]">
            Saved problems ({filteredProblems.length})
          </div>
          {filteredProblems.length === 0 ? (
            <div className="p-5 text-sm text-[var(--lp-text-muted)]">
              No problems match your current search or filter.
            </div>
          ) : (
            <div className="divide-y divide-[var(--lp-border)]">
              {filteredProblems.map((problem) => {
                const isSelected = activeProblem?.id === problem.id;
                const stageMeta = WORKFLOW_STAGES.find((s) => s.id === problem.status);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    onClick={() => {
                      onSelectProblem(problem.id);
                      setAiResult(null);
                      setAiError(null);
                    }}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-blue-600/10 dark:bg-blue-500/12'
                        : 'hover:bg-[var(--lp-surface-elevated)]/60'
                    }`}
                  >
                    <div
                      className={`text-sm font-medium ${
                        isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--lp-text)]'
                      }`}
                    >
                      {problem.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[var(--lp-text-muted)]">
                      <span>{problem.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{stageMeta?.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{problem.priority}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Problem Workspace */}
        {activeProblem && analysis ? (
          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-xl lp-surface p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-[var(--lp-text-muted)]">
                    {activeProblem.category} · Updated {formatShortDate(activeProblem.updatedAt)} ·{' '}
                    <span className="capitalize">{activeProblem.priority} priority</span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-bold text-[var(--lp-text)]">
                    {activeProblem.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditProblem(activeProblem)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (state.preferences.confirmDeletes) {
                        setConfirmDeleteId(activeProblem.id);
                      } else {
                        onDeleteProblem(activeProblem.id);
                      }
                    }}
                    aria-label={`Delete problem ${activeProblem.title}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5 pt-5 border-t border-[var(--lp-border)]">
                <div>
                  <div className="text-xs font-medium text-[var(--lp-text-muted)]">
                    Situation description
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--lp-text)]">
                    {activeProblem.description}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-medium text-[var(--lp-text-muted)]">
                    Desired outcome
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--lp-text)]">
                    {activeProblem.desiredOutcome}
                  </p>
                </div>
              </div>

              {/* Stage Switcher */}
              <div className="mt-5 pt-5 border-t border-[var(--lp-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="stage-select" className="text-xs font-medium text-[var(--lp-text-muted)] whitespace-nowrap">
                    Workflow stage:
                  </label>
                  <select
                    id="stage-select"
                    value={activeProblem.status}
                    onChange={(e) =>
                      onUpdateProblem(activeProblem.id, {
                        status: e.target.value as ProblemStatus,
                      })
                    }
                    className="rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--lp-text)]"
                  >
                    {WORKFLOW_STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.step}. {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('solutions', activeProblem.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg lp-gradient-brand px-4 py-2 text-xs font-medium text-white hover:opacity-95 whitespace-nowrap self-start sm:self-auto"
                >
                  <span>Explore Solutions ({activeSolutions.length})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Structured Deterministic Analysis */}
            <div className="rounded-xl lp-surface p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-[var(--lp-text)]">
                    Structured analysis (deterministic)
                  </h3>
                  <p className="text-xs text-[var(--lp-text-muted)]">
                    Rule-based readiness check computed locally from your inputs — no AI call performed.
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--lp-text)]">
                    {analysis.readinessScore}%
                  </span>
                  <div className="text-[11px] text-[var(--lp-text-muted)]">Definition completeness</div>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-[var(--lp-surface-elevated)] overflow-hidden">
                <div
                  className="h-full lp-gradient-brand transition-all duration-300"
                  style={{ width: `${analysis.readinessScore}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-4 text-center py-3 border-y border-[var(--lp-border)]">
                <div>
                  <div className="font-mono text-lg font-semibold tabular-nums text-[var(--lp-text)]">
                    {activeProblem.components.length}
                  </div>
                  <div className="text-xs text-[var(--lp-text-muted)]">Components</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-semibold tabular-nums text-[var(--lp-text)]">
                    {analysis.hardConstraintCount} / {analysis.softConstraintCount}
                  </div>
                  <div className="text-xs text-[var(--lp-text-muted)]">Hard / Soft limits</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-semibold tabular-nums text-[var(--lp-text)]">
                    {activeSolutions.length}
                  </div>
                  <div className="text-xs text-[var(--lp-text-muted)]">Options mapped</div>
                </div>
              </div>

              <div className="mt-4 text-sm text-[var(--lp-text)]">
                <span className="font-medium">Recommended next step:</span>{' '}
                <span className="text-[var(--lp-text-muted)]">{analysis.recommendedNextStep}</span>
              </div>

              {analysis.gaps.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-xs text-amber-600 dark:text-amber-400">
                  {analysis.gaps.map((gap) => (
                    <li key={gap}>• {gap}</li>
                  ))}
                </ul>
              )}

              {/* Optional Server-side AI Assist */}
              <div className="mt-5 pt-4 border-t border-[var(--lp-border)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[var(--lp-text-muted)]">
                    Optional server-side AI assistant (requires hosted backend & API key).
                  </p>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleRunOptionalAi}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] disabled:opacity-60 whitespace-nowrap"
                  >
                    {aiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                    )}
                    <span>{aiLoading ? 'Analyzing...' : 'Suggest Breakdown with AI'}</span>
                  </button>
                </div>
                {aiError && (
                  <p className="mt-2.5 text-xs text-amber-600 dark:text-amber-400">{aiError}</p>
                )}
                {aiResult && (
                  <div className="mt-3 rounded-lg bg-[var(--lp-surface-elevated)] p-4 space-y-2.5 text-xs">
                    <div className="font-medium text-[var(--lp-text)]">AI Summary</div>
                    <p className="text-[var(--lp-text-muted)] leading-relaxed">{aiResult.summary}</p>
                    {aiResult.suggestedComponents.length > 0 && (
                      <div>
                        <div className="font-medium text-[var(--lp-text)] mb-1">
                          Suggested components
                        </div>
                        <ul className="space-y-1 text-[var(--lp-text-muted)]">
                          {aiResult.suggestedComponents.map((item) => (
                            <li key={item}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiResult.missingQuestions.length > 0 && (
                      <div>
                        <div className="font-medium text-[var(--lp-text)] mb-1">
                          Questions to verify
                        </div>
                        <ul className="space-y-1 text-[var(--lp-text-muted)]">
                          {aiResult.missingQuestions.map((item) => (
                            <li key={item}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Components & Missing Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl lp-surface p-5">
                <h3 className="text-sm font-semibold text-[var(--lp-text)]">
                  Smaller components
                </h3>
                <p className="mt-0.5 text-xs text-[var(--lp-text-muted)]">
                  Break complex problems into manageable parts.
                </p>
                <form onSubmit={handleAddComponent} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={componentLabel}
                    onChange={(e) => setComponentLabel(e.target.value)}
                    placeholder="Add a component..."
                    aria-label="New problem component"
                    className="flex-1 min-w-0 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-1.5 text-xs text-[var(--lp-text)] lp-focus"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] shrink-0"
                  >
                    Add
                  </button>
                </form>
                <ul className="mt-3 space-y-2">
                  {activeProblem.components.length === 0 ? (
                    <li className="text-xs text-[var(--lp-text-muted)]">No components added yet.</li>
                  ) : (
                    activeProblem.components.map((cmp) => (
                      <li
                        key={cmp.id}
                        className="flex items-start justify-between gap-2 border-b border-[var(--lp-border)] pb-2 last:border-b-0 last:pb-0 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="text-[var(--lp-text)]">{cmp.label}</div>
                          {cmp.notes && (
                            <div className="text-xs text-[var(--lp-text-muted)] mt-0.5">
                              {cmp.notes}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove component ${cmp.label}`}
                          onClick={() =>
                            onUpdateProblem(activeProblem.id, {
                              components: activeProblem.components.filter((c) => c.id !== cmp.id),
                            })
                          }
                          className="text-[var(--lp-text-muted)] hover:text-rose-500 p-1 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="rounded-xl lp-surface p-5">
                <h3 className="text-sm font-semibold text-[var(--lp-text)]">
                  Missing information
                </h3>
                <p className="mt-0.5 text-xs text-[var(--lp-text-muted)]">
                  Track facts to confirm before making a final decision.
                </p>
                <form onSubmit={handleAddMissingInfo} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={missingItem}
                    onChange={(e) => setMissingItem(e.target.value)}
                    placeholder="Add open question..."
                    aria-label="New missing information item"
                    className="flex-1 min-w-0 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-1.5 text-xs text-[var(--lp-text)] lp-focus"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] shrink-0"
                  >
                    Add
                  </button>
                </form>
                <ul className="mt-3 space-y-2">
                  {activeProblem.missingInformation.length === 0 ? (
                    <li className="text-xs text-[var(--lp-text-muted)]">
                      No open information gaps logged.
                    </li>
                  ) : (
                    activeProblem.missingInformation.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-start justify-between gap-2 border-b border-[var(--lp-border)] pb-2 last:border-b-0 last:pb-0 text-sm"
                      >
                        <span className="text-[var(--lp-text)]">{item}</span>
                        <button
                          type="button"
                          aria-label={`Remove missing info ${item}`}
                          onClick={() =>
                            onUpdateProblem(activeProblem.id, {
                              missingInformation: activeProblem.missingInformation.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="text-[var(--lp-text-muted)] hover:text-rose-500 p-1 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            {/* Constraints Manager */}
            <div className="rounded-xl lp-surface p-5">
              <h3 className="text-sm font-semibold text-[var(--lp-text)]">Constraints</h3>
              <p className="mt-0.5 text-xs text-[var(--lp-text-muted)]">
                Separate hard non-negotiables from flexible preferences.
              </p>
              <form
                onSubmit={handleConstraintSubmit}
                className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2"
              >
                <input
                  type="text"
                  value={constraintLabel}
                  onChange={(e) => setConstraintLabel(e.target.value)}
                  placeholder="e.g., Stay under $500/month or complete before July"
                  aria-label="Constraint description"
                  className="sm:col-span-6 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs text-[var(--lp-text)] lp-focus"
                />
                <select
                  aria-label="Constraint category"
                  value={constraintCategory}
                  onChange={(e) => setConstraintCategory(e.target.value as ConstraintCategory)}
                  className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2.5 py-2 text-xs text-[var(--lp-text)]"
                >
                  <option value="budget">Budget</option>
                  <option value="time">Time</option>
                  <option value="resource">Resource</option>
                  <option value="personal">Personal</option>
                  <option value="external">External</option>
                </select>
                <select
                  aria-label="Constraint severity"
                  value={constraintSeverity}
                  onChange={(e) => setConstraintSeverity(e.target.value as 'soft' | 'hard')}
                  className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2.5 py-2 text-xs text-[var(--lp-text)]"
                >
                  <option value="hard">Hard limit</option>
                  <option value="soft">Soft limit</option>
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-lg lp-gradient-brand px-3 py-2 text-xs font-medium text-white hover:opacity-95"
                >
                  Add Limit
                </button>
              </form>

              <div className="mt-4 divide-y divide-[var(--lp-border)]">
                {activeConstraints.length === 0 ? (
                  <p className="text-xs text-[var(--lp-text-muted)] py-2">
                    No constraints defined yet.
                  </p>
                ) : (
                  activeConstraints.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="text-[var(--lp-text)]">{c.label}</div>
                        <div className="text-xs text-[var(--lp-text-muted)] capitalize">
                          {c.category} · {c.severity} constraint
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete constraint ${c.label}`}
                        onClick={() => onDeleteConstraint(c.id)}
                        className="text-[var(--lp-text-muted)] hover:text-rose-500 p-1 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 rounded-xl lp-surface p-8 text-center text-sm text-[var(--lp-text-muted)]">
            Select a problem from the list to inspect and analyze it.
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete this problem?"
        description="This will remove the problem along with its constraints, solutions, criteria scores, action plans, tasks, and recorded outcomes."
        confirmLabel="Delete Problem"
        onConfirm={() => {
          if (confirmDeleteId) {
            onDeleteProblem(confirmDeleteId);
            onSelectProblem(null);
          }
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}
