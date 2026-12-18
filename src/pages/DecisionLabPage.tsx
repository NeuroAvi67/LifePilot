import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  GitCompareArrows,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { LifepilotState, NavSection } from '../types/lifepilot';
import {
  buildTradeOffComparison,
  clampWeight,
  evaluateSolutions,
} from '../utils/decisionMath';
import { validateCriterionInput } from '../utils/validation';
import { EmptyState } from '../components/EmptyState';
import { DecisionConfirmModal } from '../features/decisions/DecisionConfirmModal';

interface DecisionLabPageProps {
  state: LifepilotState;
  selectedProblemId: string | null;
  onSelectProblem: (problemId: string) => void;
  onAddCriterion: (problemId: string, name: string, description: string, weight: number) => void;
  onUpdateCriterion: (
    criterionId: string,
    patch: { name?: string; description?: string; weight?: number }
  ) => void;
  onDeleteCriterion: (criterionId: string) => void;
  onSetScore: (problemId: string, solutionId: string, criterionId: string, score: number) => void;
  onSelectFinalDecision: (problemId: string, solutionId: string, rationale: string) => void;
  onCreatePlanFromDecision: (problemId: string, solutionId: string) => void;
  onNavigate: (section: NavSection, problemId?: string) => void;
  onNewProblem: () => void;
}

const SERIES_COLORS = ['#3b82f6', '#7c3aed', '#10b981', '#f59e0b', '#0ea5e9'];

export function DecisionLabPage({
  state,
  selectedProblemId,
  onSelectProblem,
  onAddCriterion,
  onUpdateCriterion,
  onDeleteCriterion,
  onSetScore,
  onSelectFinalDecision,
  onCreatePlanFromDecision,
  onNavigate,
  onNewProblem,
}: DecisionLabPageProps) {
  const [newCritName, setNewCritName] = useState('');
  const [newCritDesc, setNewCritDesc] = useState('');
  const [newCritWeight, setNewCritWeight] = useState('25');
  const [critError, setCritError] = useState<string | null>(null);
  const [confirmSolId, setConfirmSolId] = useState<string | null>(null);

  const isDark = state.preferences.theme === 'dark';
  const gridColor = isDark ? '#1e2c4a' : '#e2e8f0';
  const axisColor = isDark ? '#8fa0be' : '#526178';
  const tooltipBg = isDark ? '#0f1629' : '#ffffff';
  const tooltipBorder = isDark ? '#1e2c4a' : '#dce3f0';

  const activeProblem =
    state.problems.find((p) => p.id === selectedProblemId) ?? state.problems[0] ?? null;

  const solutions = useMemo(
    () => (activeProblem ? state.solutions.filter((s) => s.problemId === activeProblem.id) : []),
    [activeProblem, state.solutions]
  );

  const criteria = useMemo(
    () => (activeProblem ? state.criteria.filter((c) => c.problemId === activeProblem.id) : []),
    [activeProblem, state.criteria]
  );

  const problemScores = useMemo(
    () => (activeProblem ? state.scores.filter((s) => s.problemId === activeProblem.id) : []),
    [activeProblem, state.scores]
  );

  const evaluations = useMemo(
    () => evaluateSolutions(solutions, criteria, problemScores),
    [criteria, problemScores, solutions]
  );

  const tradeOff = useMemo(() => buildTradeOffComparison(evaluations), [evaluations]);

  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);

  const barChartData = evaluations.map((ev) => ({
    name: ev.solutionTitle.length > 22 ? `${ev.solutionTitle.slice(0, 20)}…` : ev.solutionTitle,
    fullName: ev.solutionTitle,
    score: ev.normalizedScore,
  }));

  const radarData = criteria.map((crt) => {
    const row: Record<string, string | number> = {
      criterion: crt.name.length > 16 ? `${crt.name.slice(0, 14)}…` : crt.name,
    };
    solutions.slice(0, 4).forEach((sol) => {
      const found = problemScores.find(
        (sc) => sc.solutionId === sol.id && sc.criterionId === crt.id
      );
      row[sol.id] = found ? found.score : 0;
    });
    return row;
  });

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem) return;
    const weight = Number(newCritWeight);
    const validation = validateCriterionInput({ name: newCritName, weight });
    if (!validation.valid) {
      setCritError(Object.values(validation.errors)[0] ?? 'Invalid criterion.');
      return;
    }
    onAddCriterion(activeProblem.id, newCritName, newCritDesc, weight);
    setNewCritName('');
    setNewCritDesc('');
    setNewCritWeight('25');
    setCritError(null);
  };

  if (!activeProblem) {
    return (
      <EmptyState
        icon={<GitCompareArrows className="h-5 w-5" />}
        title="No problem selected"
        description="Create a problem and add solution options to run a weighted decision comparison."
        actionLabel="Create First Problem"
        onAction={onNewProblem}
      />
    );
  }

  const confirmSolution = solutions.find((s) => s.id === confirmSolId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--lp-text)]">
            Decision Lab
          </h1>
          <p className="text-sm text-[var(--lp-text-muted)]">
            Configure weighted criteria, score alternatives from 0 to 10, review trade-offs, and choose deliberately.
          </p>
        </div>

        <select
          aria-label="Select problem for decision comparison"
          value={activeProblem.id}
          onChange={(e) => onSelectProblem(e.target.value)}
          className="rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] pl-3 pr-8 py-2 text-sm text-[var(--lp-text)] w-full lg:w-auto lg:max-w-md truncate"
        >
          {state.problems.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>

      {solutions.length === 0 ? (
        <EmptyState
          icon={<GitCompareArrows className="h-5 w-5" />}
          title="Add solutions before comparing"
          description="You need solution alternatives for this problem before assigning weighted decision scores."
          actionLabel="Open Solution Explorer"
          onAction={() => onNavigate('solutions', activeProblem.id)}
        />
      ) : (
        <>
          {/* Trade-off Summary & Selected Decision Banner */}
          <div className="rounded-xl lp-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Deterministic trade-off summary
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--lp-text)]">
                {tradeOff.summary}
              </p>
              {activeProblem.selectedSolutionId && (
                <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                  Selected decision:{' '}
                  <span className="font-semibold">
                    {solutions.find((s) => s.id === activeProblem.selectedSolutionId)?.title ?? 'Option'}
                  </span>
                  {activeProblem.decisionRationale && (
                    <span className="text-[var(--lp-text-muted)]">
                      {' '}— {activeProblem.decisionRationale}
                    </span>
                  )}
                </div>
              )}
            </div>

            {activeProblem.selectedSolutionId && (
              <button
                type="button"
                onClick={() =>
                  onCreatePlanFromDecision(activeProblem.id, activeProblem.selectedSolutionId!)
                }
                className="inline-flex items-center gap-1.5 rounded-lg lp-gradient-brand px-4 py-2 text-xs font-medium text-white hover:opacity-95 whitespace-nowrap shrink-0 self-start lg:self-center"
              >
                <span>Turn Into Action Plan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Criteria Manager */}
          <section className="rounded-xl lp-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--lp-text)]">
                  Evaluation criteria
                </h2>
                <p className="text-xs text-[var(--lp-text-muted)]">
                  Weights are automatically normalized to 100% during score calculation.
                </p>
              </div>
              <div className="font-mono text-xs tabular-nums text-[var(--lp-text-muted)]">
                Total weight: <span className="font-semibold text-[var(--lp-text)]">{totalWeight}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              {criteria.map((crt) => {
                const pct = totalWeight > 0 ? Math.round((crt.weight / totalWeight) * 100) : 0;
                return (
                  <div
                    key={crt.id}
                    className="rounded-lg bg-[var(--lp-surface-elevated)] px-3.5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[var(--lp-text)] truncate">
                        {crt.name}
                      </div>
                      <div className="mt-1 flex items-center gap-2.5">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          aria-label={`Weight for ${crt.name}`}
                          value={crt.weight}
                          onChange={(e) =>
                            onUpdateCriterion(crt.id, {
                              weight: clampWeight(Number(e.target.value)),
                            })
                          }
                          className="w-full accent-blue-600"
                        />
                        <span className="font-mono text-xs tabular-nums text-[var(--lp-text)] w-12 text-right shrink-0">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCriterion(crt.id)}
                      aria-label={`Remove criterion ${crt.name}`}
                      className="text-[var(--lp-text-muted)] hover:text-rose-500 p-1 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAddCriterion}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-3 border-t border-[var(--lp-border)]"
            >
              <input
                type="text"
                value={newCritName}
                onChange={(e) => {
                  setNewCritName(e.target.value);
                  if (critError) setCritError(null);
                }}
                placeholder="New criterion (e.g., Reversibility)"
                aria-label="New criterion name"
                className="sm:col-span-4 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs text-[var(--lp-text)] lp-focus"
              />
              <input
                type="text"
                value={newCritDesc}
                onChange={(e) => setNewCritDesc(e.target.value)}
                placeholder="Short description (optional)"
                aria-label="Criterion description"
                className="sm:col-span-4 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-xs text-[var(--lp-text)] lp-focus"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={newCritWeight}
                onChange={(e) => setNewCritWeight(e.target.value)}
                aria-label="Criterion weight"
                className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 font-mono text-xs tabular-nums text-[var(--lp-text)] lp-focus"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--lp-border)] px-3 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Criterion</span>
              </button>
            </form>
            {critError && <p className="mt-1.5 text-xs text-rose-500">{critError}</p>}
          </section>

          {/* Interactive Score Matrix */}
          <section className="rounded-xl lp-surface overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--lp-border)]">
              <h2 className="text-base font-semibold text-[var(--lp-text)]">
                Weighted scoring matrix (0–10)
              </h2>
              <p className="text-xs text-[var(--lp-text-muted)]">
                Rate how well each alternative satisfies each criterion. Totals recalculate instantly.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[var(--lp-border)] bg-[var(--lp-surface-elevated)]/40 text-left text-xs text-[var(--lp-text-muted)]">
                    <th className="py-3 px-4 font-medium">Alternative</th>
                    {criteria.map((crt) => (
                      <th key={crt.id} className="py-3 px-3 font-medium text-right whitespace-nowrap">
                        <div>{crt.name}</div>
                        <div className="font-mono text-[11px] tabular-nums opacity-80">
                          wt {crt.weight}
                        </div>
                      </th>
                    ))}
                    <th className="py-3 px-4 font-medium text-right whitespace-nowrap">
                      Weighted Score
                    </th>
                    <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lp-border)]">
                  {evaluations.map((ev) => {
                    const isSelected = activeProblem.selectedSolutionId === ev.solutionId;
                    return (
                      <tr
                        key={ev.solutionId}
                        className={isSelected ? 'bg-blue-600/6 dark:bg-blue-500/8' : 'hover:bg-[var(--lp-surface-elevated)]/40'}
                      >
                        <td className="py-3 px-4 font-medium text-[var(--lp-text)] max-w-[230px]">
                          <div className="truncate">{ev.solutionTitle}</div>
                          {ev.strengths.length > 0 && (
                            <div className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400 truncate">
                              Strong: {ev.strengths.slice(0, 2).join(', ')}
                            </div>
                          )}
                        </td>
                        {criteria.map((crt) => {
                          const existing = problemScores.find(
                            (s) => s.solutionId === ev.solutionId && s.criterionId === crt.id
                          );
                          const val = existing ? existing.score : 0;
                          return (
                            <td key={crt.id} className="py-3 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                max={10}
                                step={0.5}
                                aria-label={`Score for ${ev.solutionTitle} on ${crt.name}`}
                                value={val}
                                onChange={(e) =>
                                  onSetScore(
                                    activeProblem.id,
                                    ev.solutionId,
                                    crt.id,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-16 rounded-md border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2 py-1 text-right font-mono text-xs tabular-nums text-[var(--lp-text)] lp-focus"
                              />
                            </td>
                          );
                        })}
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[var(--lp-text)]">
                          {ev.normalizedScore.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setConfirmSolId(ev.solutionId)}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'border border-[var(--lp-border)] text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                            <span>{isSelected ? 'Selected' : 'Select'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl lp-surface p-5">
              <h2 className="text-base font-semibold text-[var(--lp-text)]">
                Weighted score comparison
              </h2>
              <p className="text-xs text-[var(--lp-text-muted)] mb-4">
                Normalized total out of 100 points
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={{ stroke: gridColor }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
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
                    <Bar dataKey="score" radius={[0, 6, 6, 0]} maxBarSize={30} isAnimationActive={false}>
                      {barChartData.map((entry, idx) => (
                        <Cell key={entry.fullName} fill={SERIES_COLORS[idx % SERIES_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl lp-surface p-5">
              <h2 className="text-base font-semibold text-[var(--lp-text)]">
                Criteria trade-off profile
              </h2>
              <p className="text-xs text-[var(--lp-text-muted)] mb-4">
                Raw scores (0–10) across up to four alternatives
              </p>
              {criteria.length < 3 ? (
                <div className="h-64 flex items-center justify-center text-sm text-[var(--lp-text-muted)]">
                  Add at least 3 criteria to render the radar comparison chart.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} outerRadius="68%" cy="45%">
                      <PolarGrid stroke={gridColor} />
                      <PolarAngleAxis dataKey="criterion" tick={{ fill: axisColor, fontSize: 11 }} />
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
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {solutions.slice(0, 4).map((sol, idx) => (
                        <Radar
                          key={sol.id}
                          name={sol.title.slice(0, 22)}
                          dataKey={sol.id}
                          stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                          fill={SERIES_COLORS[idx % SERIES_COLORS.length]}
                          fillOpacity={0.14}
                          isAnimationActive={false}
                        />
                      ))}
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <DecisionConfirmModal
        open={Boolean(confirmSolution)}
        solutionTitle={confirmSolution?.title ?? ''}
        problemTitle={activeProblem.title}
        initialRationale={activeProblem.decisionRationale}
        onClose={() => setConfirmSolId(null)}
        onConfirm={(rationale) => {
          if (confirmSolution) {
            onSelectFinalDecision(activeProblem.id, confirmSolution.id, rationale);
          }
        }}
      />
    </div>
  );
}
