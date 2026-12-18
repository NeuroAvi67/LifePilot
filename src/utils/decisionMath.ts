import type {
  ActionPlan,
  DecisionCriterion,
  DecisionScore,
  Problem,
  ProblemConstraint,
  ProblemStatus,
  Solution,
  SolutionEvaluation,
  Task,
  TradeOffComparison,
} from '../types/lifepilot';

export const WORKFLOW_STAGES: {
  id: ProblemStatus;
  step: number;
  label: string;
  description: string;
}[] = [
  { id: 'understand', step: 1, label: 'Understand', description: 'Define the core problem and desired outcome.' },
  { id: 'analyze', step: 2, label: 'Analyze', description: 'Break down constraints, components, and gaps.' },
  { id: 'explore', step: 3, label: 'Explore', description: 'List options with pros, cons, and requirements.' },
  { id: 'decide', step: 4, label: 'Decide', description: 'Compare alternatives using weighted criteria.' },
  { id: 'execute', step: 5, label: 'Execute', description: 'Convert the decision into milestones and tasks.' },
  { id: 'improve', step: 6, label: 'Improve', description: 'Review outcomes and record lessons learned.' },
];

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(10, Math.round(value * 10) / 10));
}

export function clampWeight(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

/**
 * Evaluates every solution for a given problem using normalized criteria weights.
 * Deterministic weighted average scaled to 0–100.
 */
export function evaluateSolutions(
  solutions: Solution[],
  criteria: DecisionCriterion[],
  scores: DecisionScore[]
): SolutionEvaluation[] {
  const totalWeight = criteria.reduce((sum, c) => sum + Math.max(0, c.weight), 0);

  const scoreMap = new Map<string, number>();
  for (const s of scores) {
    scoreMap.set(`${s.solutionId}::${s.criterionId}`, clampScore(s.score));
  }

  return solutions
    .map((solution) => {
      let weightedSum = 0;
      let scoredCount = 0;

      const breakdown = criteria.map((criterion) => {
        const safeWeight = Math.max(0, criterion.weight);
        const normalizedWeight = totalWeight > 0 ? safeWeight / totalWeight : 0;
        const key = `${solution.id}::${criterion.id}`;
        const hasScore = scoreMap.has(key);
        const rawScore = hasScore ? (scoreMap.get(key) ?? 0) : 0;
        if (hasScore && rawScore > 0) {
          scoredCount += 1;
        }
        const weightedContribution = normalizedWeight * rawScore * 10;
        weightedSum += weightedContribution;

        return {
          criterionId: criterion.id,
          criterionName: criterion.name,
          weight: safeWeight,
          normalizedWeight: Math.round(normalizedWeight * 1000) / 10,
          rawScore,
          weightedContribution: Math.round(weightedContribution * 10) / 10,
        };
      });

      const strengths = breakdown
        .filter((b) => b.rawScore >= 7.5)
        .sort((a, b) => b.rawScore - a.rawScore)
        .map((b) => b.criterionName);

      const weaknesses = breakdown
        .filter((b) => b.rawScore > 0 && b.rawScore <= 4.5)
        .sort((a, b) => a.rawScore - b.rawScore)
        .map((b) => b.criterionName);

      const normalizedScore = Math.round(weightedSum * 10) / 10;
      const completionRate =
        criteria.length > 0 ? Math.round((scoredCount / criteria.length) * 100) : 0;

      return {
        solutionId: solution.id,
        solutionTitle: solution.title,
        totalWeightedScore: normalizedScore,
        normalizedScore,
        completionRate,
        breakdown,
        strengths,
        weaknesses,
      };
    })
    .sort((a, b) => b.normalizedScore - a.normalizedScore);
}

/**
 * Generates a deterministic trade-off summary comparing the top two alternatives.
 */
export function buildTradeOffComparison(
  evaluations: SolutionEvaluation[]
): TradeOffComparison {
  if (evaluations.length === 0) {
    return {
      leader: null,
      runnerUp: null,
      scoreGap: 0,
      summary: 'Add at least two solutions and score your criteria to compare trade-offs.',
      keyDifferences: [],
    };
  }

  const leader = evaluations[0];
  const runnerUp = evaluations.length > 1 ? evaluations[1] : null;

  if (!runnerUp) {
    return {
      leader,
      runnerUp: null,
      scoreGap: 0,
      summary: `${leader.solutionTitle} is currently the only evaluated option (${leader.normalizedScore.toFixed(1)}/100). Add another solution to compare trade-offs.`,
      keyDifferences: [],
    };
  }

  const scoreGap = Math.round((leader.normalizedScore - runnerUp.normalizedScore) * 10) / 10;

  const runnerMap = new Map(runnerUp.breakdown.map((b) => [b.criterionId, b]));
  const keyDifferences = leader.breakdown
    .map((b) => {
      const other = runnerMap.get(b.criterionId);
      const runnerUpScore = other ? other.rawScore : 0;
      return {
        criterionName: b.criterionName,
        leaderScore: b.rawScore,
        runnerUpScore,
        delta: Math.round((b.rawScore - runnerUpScore) * 10) / 10,
      };
    })
    .filter((d) => Math.abs(d.delta) >= 1)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  let summary = '';
  if (leader.normalizedScore === 0 && runnerUp.normalizedScore === 0) {
    summary = 'No criteria scores entered yet. Rate each alternative from 1 to 10 to calculate weighted rankings.';
  } else if (scoreGap < 3) {
    const topGain = keyDifferences.find((d) => d.delta > 0);
    const topLoss = keyDifferences.find((d) => d.delta < 0);
    summary = `${leader.solutionTitle} and ${runnerUp.solutionTitle} are closely matched (gap of ${scoreGap.toFixed(1)} pts).`;
    if (topGain && topLoss) {
      summary += ` ${leader.solutionTitle} leads on ${topGain.criterionName}, while ${runnerUp.solutionTitle} leads on ${topLoss.criterionName}. Review criteria weights before locking in.`;
    }
  } else {
    const leaderWins = keyDifferences
      .filter((d) => d.delta > 0)
      .slice(0, 2)
      .map((d) => d.criterionName);
    const runnerWins = keyDifferences
      .filter((d) => d.delta < 0)
      .slice(0, 2)
      .map((d) => d.criterionName);

    summary = `${leader.solutionTitle} leads ${runnerUp.solutionTitle} by ${scoreGap.toFixed(1)} pts overall.`;
    if (leaderWins.length > 0) {
      summary += ` Key advantage: ${leaderWins.join(' and ')}.`;
    }
    if (runnerWins.length > 0) {
      summary += ` Trade-off: ${runnerUp.solutionTitle} scores higher on ${runnerWins.join(' and ')}.`;
    }
  }

  return {
    leader,
    runnerUp,
    scoreGap,
    summary,
    keyDifferences,
  };
}

/**
 * Deterministic rule-based problem readiness & breakdown summary.
 * Clearly distinct from any AI model analysis.
 */
export function buildDeterministicProblemAnalysis(
  problem: Problem,
  constraints: ProblemConstraint[],
  solutions: Solution[]
): {
  readinessScore: number;
  hardConstraintCount: number;
  softConstraintCount: number;
  gaps: string[];
  recommendedNextStep: string;
  suggestedStage: ProblemStatus;
} {
  const hardConstraintCount = constraints.filter((c) => c.severity === 'hard').length;
  const softConstraintCount = constraints.filter((c) => c.severity === 'soft').length;
  const gaps: string[] = [];

  if (!problem.description.trim() || problem.description.trim().length < 24) {
    gaps.push('Add more concrete context to the problem description.');
  }
  if (!problem.desiredOutcome.trim()) {
    gaps.push('Define a measurable desired outcome so options can be evaluated fairly.');
  }
  if (constraints.length === 0) {
    gaps.push('Identify at least one constraint (budget, time, energy, or external limit).');
  }
  if (problem.components.length < 2) {
    gaps.push('Break this problem into at least 2 smaller components to reduce overwhelm.');
  }
  if (problem.missingInformation.length > 0) {
    gaps.push(`Resolve ${problem.missingInformation.length} open information gap${problem.missingInformation.length > 1 ? 's' : ''} before finalizing.`);
  }
  if (solutions.length < 2) {
    gaps.push('Explore at least 2 distinct solution options before deciding.');
  }

  let points = 0;
  if (problem.title.trim().length >= 5) points += 15;
  if (problem.description.trim().length >= 24) points += 20;
  if (problem.desiredOutcome.trim().length >= 10) points += 20;
  if (constraints.length > 0) points += 15;
  if (problem.components.length >= 2) points += 15;
  if (solutions.length >= 2) points += 15;

  let recommendedNextStep = 'Review your outcome statement and add constraints.';
  let suggestedStage: ProblemStatus = 'analyze';

  if (problem.selectedSolutionId) {
    recommendedNextStep = 'Track milestones in Action Planner and record an outcome once complete.';
    suggestedStage = 'execute';
  } else if (solutions.length >= 2) {
    recommendedNextStep = 'Move to Decision Lab to assign criteria weights and score your options.';
    suggestedStage = 'decide';
  } else if (constraints.length > 0 && problem.components.length >= 2) {
    recommendedNextStep = 'Open Solution Explorer to compare at least two viable approaches.';
    suggestedStage = 'explore';
  } else if (problem.desiredOutcome.trim()) {
    recommendedNextStep = 'List hard/soft constraints and split the problem into sub-components.';
    suggestedStage = 'analyze';
  }

  return {
    readinessScore: Math.min(100, points),
    hardConstraintCount,
    softConstraintCount,
    gaps,
    recommendedNextStep,
    suggestedStage,
  };
}

export function calculatePlanProgress(tasks: Task[]): {
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
  overdue: number;
} {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const remaining = total - completed;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = tasks.filter(
    (t) => !t.completed && t.dueDate && t.dueDate < today
  ).length;

  return { total, completed, remaining, percentage, overdue };
}

export function getActivePlansCount(plans: ActionPlan[]): number {
  return plans.filter((p) => p.status === 'active').length;
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'No date';
  const parsed = iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function parseMultilineList(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}
