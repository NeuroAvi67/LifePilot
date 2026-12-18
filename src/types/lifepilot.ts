export type NavSection =
  | 'dashboard'
  | 'problems'
  | 'solutions'
  | 'decisions'
  | 'planner'
  | 'history'
  | 'settings';

export type ProblemStatus =
  | 'understand'
  | 'analyze'
  | 'explore'
  | 'decide'
  | 'execute'
  | 'improve';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'critical';

export type ConstraintCategory =
  | 'budget'
  | 'time'
  | 'resource'
  | 'personal'
  | 'external';

export type ThemeMode = 'dark' | 'light';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  focusArea: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProblemComponent {
  id: string;
  label: string;
  notes: string;
  missingInfo: string;
}

export interface Problem {
  id: string;
  userId: string;
  title: string;
  description: string;
  desiredOutcome: string;
  category: string;
  priority: PriorityLevel;
  status: ProblemStatus;
  components: ProblemComponent[];
  missingInformation: string[];
  selectedSolutionId: string | null;
  decisionRationale: string;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProblemConstraint {
  id: string;
  problemId: string;
  userId: string;
  label: string;
  category: ConstraintCategory;
  severity: 'soft' | 'hard';
  createdAt: string;
}

export interface Solution {
  id: string;
  problemId: string;
  userId: string;
  title: string;
  summary: string;
  advantages: string[];
  disadvantages: string[];
  requirements: string[];
  limitations: string[];
  estimatedEffort: 'low' | 'medium' | 'high';
  estimatedCost: string;
  source: 'user' | 'template' | 'ai';
  createdAt: string;
  updatedAt: string;
}

export interface DecisionCriterion {
  id: string;
  problemId: string;
  userId: string;
  name: string;
  description: string;
  weight: number;
  createdAt: string;
}

export interface DecisionScore {
  id: string;
  problemId: string;
  solutionId: string;
  criterionId: string;
  userId: string;
  score: number;
  notes: string;
  updatedAt: string;
}

export interface ActionPlan {
  id: string;
  problemId: string;
  solutionId: string | null;
  userId: string;
  title: string;
  objective: string;
  status: 'active' | 'completed' | 'archived';
  targetDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  planId: string;
  userId: string;
  title: string;
  dueDate: string;
  orderIndex: number;
  createdAt: string;
}

export interface Task {
  id: string;
  planId: string;
  milestoneId: string | null;
  userId: string;
  title: string;
  notes: string;
  priority: PriorityLevel;
  dueDate: string;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OutcomeRecord {
  id: string;
  problemId: string;
  planId: string | null;
  userId: string;
  rating: number;
  resultSummary: string;
  lessonsLearned: string;
  nextImprovement: string;
  recordedAt: string;
}

export interface AppPreferences {
  theme: ThemeMode;
  defaultCriteriaPreset: 'balanced' | 'budget-focused' | 'speed-focused';
  confirmDeletes: boolean;
  showWorkflowGuidance: boolean;
}

export interface LifepilotState {
  schemaVersion: number;
  isSampleData: boolean;
  user: UserProfile;
  preferences: AppPreferences;
  problems: Problem[];
  constraints: ProblemConstraint[];
  solutions: Solution[];
  criteria: DecisionCriterion[];
  scores: DecisionScore[];
  actionPlans: ActionPlan[];
  milestones: Milestone[];
  tasks: Task[];
  outcomes: OutcomeRecord[];
}

export interface SolutionEvaluation {
  solutionId: string;
  solutionTitle: string;
  totalWeightedScore: number;
  normalizedScore: number;
  completionRate: number;
  breakdown: {
    criterionId: string;
    criterionName: string;
    weight: number;
    normalizedWeight: number;
    rawScore: number;
    weightedContribution: number;
  }[];
  strengths: string[];
  weaknesses: string[];
}

export interface TradeOffComparison {
  leader: SolutionEvaluation | null;
  runnerUp: SolutionEvaluation | null;
  scoreGap: number;
  summary: string;
  keyDifferences: {
    criterionName: string;
    leaderScore: number;
    runnerUpScore: number;
    delta: number;
  }[];
}
