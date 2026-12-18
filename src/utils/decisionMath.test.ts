import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeterministicProblemAnalysis,
  buildTradeOffComparison,
  calculatePlanProgress,
  clampScore,
  clampWeight,
  evaluateSolutions,
} from './decisionMath';
import type {
  DecisionCriterion,
  DecisionScore,
  Problem,
  ProblemConstraint,
  Solution,
  Task,
} from '../types/lifepilot';

const makeSolution = (id: string, title: string): Solution => ({
  id,
  problemId: 'p1',
  userId: 'u1',
  title,
  summary: '',
  advantages: [],
  disadvantages: [],
  requirements: [],
  limitations: [],
  estimatedEffort: 'medium',
  estimatedCost: '',
  source: 'user',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const makeCriterion = (id: string, name: string, weight: number): DecisionCriterion => ({
  id,
  problemId: 'p1',
  userId: 'u1',
  name,
  description: '',
  weight,
  createdAt: '2026-01-01T00:00:00Z',
});

const makeScore = (solutionId: string, criterionId: string, score: number): DecisionScore => ({
  id: `${solutionId}_${criterionId}`,
  problemId: 'p1',
  solutionId,
  criterionId,
  userId: 'u1',
  score,
  notes: '',
  updatedAt: '2026-01-01T00:00:00Z',
});

test('clampScore and clampWeight constrain out-of-range and NaN inputs', () => {
  assert.equal(clampScore(14), 10);
  assert.equal(clampScore(-3), 0);
  assert.equal(clampScore(Number.NaN), 0);
  assert.equal(clampScore(7.36), 7.4);

  assert.equal(clampWeight(150), 100);
  assert.equal(clampWeight(-10), 0);
  assert.equal(clampWeight(Number.POSITIVE_INFINITY), 0);
});

test('evaluateSolutions normalizes arbitrary weights to a 0-100 scale and sorts descending', () => {
  const solutions = [makeSolution('s1', 'Option A'), makeSolution('s2', 'Option B')];
  const criteria = [makeCriterion('c1', 'Cost', 60), makeCriterion('c2', 'Quality', 20)];
  const scores = [
    makeScore('s1', 'c1', 9),
    makeScore('s1', 'c2', 5),
    makeScore('s2', 'c1', 5),
    makeScore('s2', 'c2', 10),
  ];

  const results = evaluateSolutions(solutions, criteria, scores);
  assert.equal(results[0].solutionId, 's1');
  // (0.75 * 9 + 0.25 * 5) * 10 = (6.75 + 1.25) * 10 = 80.0
  assert.equal(results[0].normalizedScore, 80);
  assert.equal(results[0].completionRate, 100);
  // (0.75 * 5 + 0.25 * 10) * 10 = (3.75 + 2.5) * 10 = 62.5
  assert.equal(results[1].normalizedScore, 62.5);
});

test('evaluateSolutions handles zero total weights safely', () => {
  const solutions = [makeSolution('s1', 'Option A')];
  const criteria = [makeCriterion('c1', 'Cost', 0)];
  const scores = [makeScore('s1', 'c1', 8)];
  const results = evaluateSolutions(solutions, criteria, scores);
  assert.equal(results[0].normalizedScore, 0);
  assert.equal(results[0].breakdown[0].normalizedWeight, 0);
});

test('buildTradeOffComparison reports score gap and leader/runner-up differences', () => {
  const solutions = [makeSolution('s1', 'Move Closer'), makeSolution('s2', 'Stay Put')];
  const criteria = [makeCriterion('c1', 'Commute', 50), makeCriterion('c2', 'Budget', 50)];
  const scores = [
    makeScore('s1', 'c1', 9),
    makeScore('s1', 'c2', 6),
    makeScore('s2', 'c1', 4),
    makeScore('s2', 'c2', 8),
  ];

  const evaluations = evaluateSolutions(solutions, criteria, scores);
  const tradeOff = buildTradeOffComparison(evaluations);

  assert.equal(tradeOff.leader?.solutionId, 's1');
  assert.equal(tradeOff.runnerUp?.solutionId, 's2');
  assert.equal(tradeOff.scoreGap, 15);
  assert.equal(tradeOff.keyDifferences.length, 2);
  assert.match(tradeOff.summary, /Commute/);
  assert.match(tradeOff.summary, /Budget/);
});

test('buildDeterministicProblemAnalysis detects missing fields and suggests correct stage', () => {
  const problem: Problem = {
    id: 'p1',
    userId: 'u1',
    title: 'Cut monthly subscriptions',
    description: 'Review recurring expenses across software, streaming, and utilities to save cash.',
    desiredOutcome: 'Reduce recurring monthly bills by 15 percent.',
    category: 'Finance',
    priority: 'high',
    status: 'analyze',
    components: [
      { id: 'c1', label: 'Audit bank statements', notes: '', missingInfo: '' },
      { id: 'c2', label: 'Cancel unused services', notes: '', missingInfo: '' },
    ],
    missingInformation: [],
    selectedSolutionId: null,
    decisionRationale: '',
    decidedAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
  const constraints: ProblemConstraint[] = [
    {
      id: 'k1',
      problemId: 'p1',
      userId: 'u1',
      label: 'Keep essential work tools',
      category: 'resource',
      severity: 'hard',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];
  const analysis = buildDeterministicProblemAnalysis(problem, constraints, [
    makeSolution('s1', 'Switch annual plans'),
  ]);
  assert.equal(analysis.hardConstraintCount, 1);
  assert.equal(analysis.suggestedStage, 'explore');
  assert.equal(analysis.readinessScore, 85);
});

test('calculatePlanProgress calculates percentage and overdue count accurately', () => {
  const tasks: Task[] = [
    {
      id: 't1',
      planId: 'ap1',
      milestoneId: null,
      userId: 'u1',
      title: 'Done task',
      notes: '',
      priority: 'high',
      dueDate: '2020-01-01',
      completed: true,
      completedAt: '2020-01-01T00:00:00Z',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    {
      id: 't2',
      planId: 'ap1',
      milestoneId: null,
      userId: 'u1',
      title: 'Overdue task',
      notes: '',
      priority: 'medium',
      dueDate: '2020-01-01',
      completed: false,
      completedAt: null,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    {
      id: 't3',
      planId: 'ap1',
      milestoneId: null,
      userId: 'u1',
      title: 'Future task',
      notes: '',
      priority: 'low',
      dueDate: '2099-12-31',
      completed: false,
      completedAt: null,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
  ];
  const progress = calculatePlanProgress(tasks);
  assert.equal(progress.total, 3);
  assert.equal(progress.completed, 1);
  assert.equal(progress.remaining, 2);
  assert.equal(progress.percentage, 33);
  assert.equal(progress.overdue, 1);
});
