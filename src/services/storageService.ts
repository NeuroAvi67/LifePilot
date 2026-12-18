import type { LifepilotState } from '../types/lifepilot';
import { createSampleState } from '../utils/seedData';

const STORAGE_KEY = 'lifepilot_workspace_v1';

export function loadWorkspaceState(): LifepilotState {
  if (typeof window === 'undefined') {
    return createSampleState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createSampleState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LifepilotState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.problems)) {
      return createSampleState();
    }
    const fallback = createSampleState();
    return {
      schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1,
      isSampleData: Boolean(parsed.isSampleData),
      user: parsed.user ?? fallback.user,
      preferences: {
        ...fallback.preferences,
        ...(parsed.preferences ?? {}),
      },
      problems: Array.isArray(parsed.problems) ? parsed.problems : [],
      constraints: Array.isArray(parsed.constraints) ? parsed.constraints : [],
      solutions: Array.isArray(parsed.solutions) ? parsed.solutions : [],
      criteria: Array.isArray(parsed.criteria) ? parsed.criteria : [],
      scores: Array.isArray(parsed.scores) ? parsed.scores : [],
      actionPlans: Array.isArray(parsed.actionPlans) ? parsed.actionPlans : [],
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      outcomes: Array.isArray(parsed.outcomes) ? parsed.outcomes : [],
    };
  } catch {
    return createSampleState();
  }
}

export function saveWorkspaceState(state: LifepilotState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportWorkspaceJson(state: LifepilotState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedWorkspace(rawJson: string): LifepilotState {
  const parsed = JSON.parse(rawJson) as Partial<LifepilotState>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }
  if (!Array.isArray(parsed.problems) || !Array.isArray(parsed.solutions)) {
    throw new Error('Backup file is missing required LIFEPILOT collections (problems, solutions).');
  }
  const fallback = createSampleState();
  return {
    schemaVersion: 1,
    isSampleData: false,
    user: parsed.user ?? fallback.user,
    preferences: { ...fallback.preferences, ...(parsed.preferences ?? {}) },
    problems: parsed.problems,
    constraints: Array.isArray(parsed.constraints) ? parsed.constraints : [],
    solutions: parsed.solutions,
    criteria: Array.isArray(parsed.criteria) ? parsed.criteria : [],
    scores: Array.isArray(parsed.scores) ? parsed.scores : [],
    actionPlans: Array.isArray(parsed.actionPlans) ? parsed.actionPlans : [],
    milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    outcomes: Array.isArray(parsed.outcomes) ? parsed.outcomes : [],
  };
}
