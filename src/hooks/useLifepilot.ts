import { useCallback, useEffect, useState } from 'react';
import type {
  ActionPlan,
  AppPreferences,
  ConstraintCategory,
  DecisionCriterion,
  LifepilotState,
  Milestone,
  OutcomeRecord,
  PriorityLevel,
  Problem,
  ProblemComponent,
  ProblemConstraint,
  ProblemStatus,
  Solution,
  Task,
  UserProfile,
} from '../types/lifepilot';
import {
  exportWorkspaceJson,
  loadWorkspaceState,
  parseImportedWorkspace,
  saveWorkspaceState,
} from '../services/storageService';
import { clampScore, clampWeight, generateId } from '../utils/decisionMath';
import { createEmptyState, createSampleState } from '../utils/seedData';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

const CRITERIA_PRESETS: Record<
  AppPreferences['defaultCriteriaPreset'],
  { name: string; description: string; weight: number }[]
> = {
  balanced: [
    { name: 'Impact', description: 'How strongly this achieves the desired outcome.', weight: 35 },
    { name: 'Cost', description: 'Total financial expense and ongoing upkeep.', weight: 25 },
    { name: 'Effort & speed', description: 'How quickly and simply this can be executed.', weight: 25 },
    { name: 'Sustainability', description: 'How well this holds up over 6–12 months.', weight: 15 },
  ],
  'budget-focused': [
    { name: 'Cost savings', description: 'Net financial impact and downside protection.', weight: 45 },
    { name: 'Impact', description: 'Core outcome achieved per dollar spent.', weight: 25 },
    { name: 'Effort & speed', description: 'Implementation time and hidden friction.', weight: 15 },
    { name: 'Risk level', description: 'Reversibility if assumptions change.', weight: 15 },
  ],
  'speed-focused': [
    { name: 'Speed to result', description: 'How fast measurable progress appears.', weight: 40 },
    { name: 'Low effort', description: 'Minimal coordination or setup required.', weight: 30 },
    { name: 'Impact', description: 'Effectiveness toward the target outcome.', weight: 20 },
    { name: 'Cost', description: 'Direct resource or cash requirement.', weight: 10 },
  ],
};

export function useLifepilot() {
  const [state, setState] = useState<LifepilotState>(() => loadWorkspaceState());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToast({ id, type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    saveWorkspaceState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.preferences.theme]);

  const dismissToast = useCallback(() => setToast(null), []);

  const addProblem = useCallback(
    (payload: {
      title: string;
      description: string;
      desiredOutcome: string;
      category: string;
      priority: PriorityLevel;
      components: ProblemComponent[];
      missingInformation: string[];
      constraints: { label: string; category: ConstraintCategory; severity: 'soft' | 'hard' }[];
    }) => {
      const now = new Date().toISOString();
      const problemId = generateId('prob');
      const problem: Problem = {
        id: problemId,
        userId: state.user.id,
        title: payload.title.trim(),
        description: payload.description.trim(),
        desiredOutcome: payload.desiredOutcome.trim(),
        category: payload.category.trim() || 'General',
        priority: payload.priority,
        status: payload.constraints.length > 0 || payload.components.length > 0 ? 'analyze' : 'understand',
        components: payload.components,
        missingInformation: payload.missingInformation,
        selectedSolutionId: null,
        decisionRationale: '',
        decidedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      const newConstraints: ProblemConstraint[] = payload.constraints.map((c) => ({
        id: generateId('con'),
        problemId,
        userId: state.user.id,
        label: c.label.trim(),
        category: c.category,
        severity: c.severity,
        createdAt: now,
      }));

      const presetCriteria = CRITERIA_PRESETS[state.preferences.defaultCriteriaPreset];
      const newCriteria: DecisionCriterion[] = presetCriteria.map((crt) => ({
        id: generateId('crt'),
        problemId,
        userId: state.user.id,
        name: crt.name,
        description: crt.description,
        weight: crt.weight,
        createdAt: now,
      }));

      setState((prev) => ({
        ...prev,
        isSampleData: false,
        problems: [problem, ...prev.problems],
        constraints: [...newConstraints, ...prev.constraints],
        criteria: [...prev.criteria, ...newCriteria],
      }));
      notify('Problem created and initialized with default criteria.');
      return problemId;
    },
    [notify, state.preferences.defaultCriteriaPreset, state.user.id]
  );

  const updateProblem = useCallback(
    (
      problemId: string,
      patch: Partial<
        Pick<
          Problem,
          | 'title'
          | 'description'
          | 'desiredOutcome'
          | 'category'
          | 'priority'
          | 'status'
          | 'components'
          | 'missingInformation'
        >
      >
    ) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        problems: prev.problems.map((p) =>
          p.id === problemId ? { ...p, ...patch, updatedAt: now } : p
        ),
      }));
      notify('Problem updated.');
    },
    [notify]
  );

  const deleteProblem = useCallback(
    (problemId: string) => {
      setState((prev) => {
        const planIds = new Set(
          prev.actionPlans.filter((ap) => ap.problemId === problemId).map((ap) => ap.id)
        );
        return {
          ...prev,
          isSampleData: false,
          problems: prev.problems.filter((p) => p.id !== problemId),
          constraints: prev.constraints.filter((c) => c.problemId !== problemId),
          solutions: prev.solutions.filter((s) => s.problemId !== problemId),
          criteria: prev.criteria.filter((c) => c.problemId !== problemId),
          scores: prev.scores.filter((s) => s.problemId !== problemId),
          actionPlans: prev.actionPlans.filter((ap) => ap.problemId !== problemId),
          milestones: prev.milestones.filter((m) => !planIds.has(m.planId)),
          tasks: prev.tasks.filter((t) => !planIds.has(t.planId)),
          outcomes: prev.outcomes.filter((o) => o.problemId !== problemId),
        };
      });
      notify('Problem and linked records removed.');
    },
    [notify]
  );

  const addConstraint = useCallback(
    (
      problemId: string,
      label: string,
      category: ConstraintCategory,
      severity: 'soft' | 'hard'
    ) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const record: ProblemConstraint = {
        id: generateId('con'),
        problemId,
        userId: state.user.id,
        label: trimmed,
        category,
        severity,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        constraints: [record, ...prev.constraints],
      }));
      notify('Constraint added.');
    },
    [notify, state.user.id]
  );

  const deleteConstraint = useCallback(
    (constraintId: string) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        constraints: prev.constraints.filter((c) => c.id !== constraintId),
      }));
      notify('Constraint removed.');
    },
    [notify]
  );

  const addSolution = useCallback(
    (payload: {
      problemId: string;
      title: string;
      summary: string;
      advantages: string[];
      disadvantages: string[];
      requirements: string[];
      limitations: string[];
      estimatedEffort: 'low' | 'medium' | 'high';
      estimatedCost: string;
      source?: Solution['source'];
    }) => {
      const now = new Date().toISOString();
      const solution: Solution = {
        id: generateId('sol'),
        problemId: payload.problemId,
        userId: state.user.id,
        title: payload.title.trim(),
        summary: payload.summary.trim(),
        advantages: payload.advantages,
        disadvantages: payload.disadvantages,
        requirements: payload.requirements,
        limitations: payload.limitations,
        estimatedEffort: payload.estimatedEffort,
        estimatedCost: payload.estimatedCost.trim() || 'Not estimated',
        source: payload.source ?? 'user',
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        solutions: [...prev.solutions, solution],
        problems: prev.problems.map((p) =>
          p.id === payload.problemId && (p.status === 'understand' || p.status === 'analyze')
            ? { ...p, status: 'explore', updatedAt: now }
            : p
        ),
      }));
      notify('Solution added to explorer.');
      return solution.id;
    },
    [notify, state.user.id]
  );

  const updateSolution = useCallback(
    (solutionId: string, patch: Partial<Omit<Solution, 'id' | 'problemId' | 'userId' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        solutions: prev.solutions.map((s) =>
          s.id === solutionId ? { ...s, ...patch, updatedAt: now } : s
        ),
      }));
      notify('Solution updated.');
    },
    [notify]
  );

  const deleteSolution = useCallback(
    (solutionId: string) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        solutions: prev.solutions.filter((s) => s.id !== solutionId),
        scores: prev.scores.filter((sc) => sc.solutionId !== solutionId),
        problems: prev.problems.map((p) =>
          p.selectedSolutionId === solutionId
            ? { ...p, selectedSolutionId: null, decisionRationale: '', decidedAt: null }
            : p
        ),
      }));
      notify('Solution deleted.');
    },
    [notify]
  );

  const addCriterion = useCallback(
    (problemId: string, name: string, description: string, weight: number) => {
      const record: DecisionCriterion = {
        id: generateId('crt'),
        problemId,
        userId: state.user.id,
        name: name.trim(),
        description: description.trim(),
        weight: clampWeight(weight),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        criteria: [...prev.criteria, record],
      }));
      notify('Evaluation criterion added.');
    },
    [notify, state.user.id]
  );

  const updateCriterion = useCallback(
    (criterionId: string, patch: Partial<Pick<DecisionCriterion, 'name' | 'description' | 'weight'>>) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        criteria: prev.criteria.map((c) =>
          c.id === criterionId
            ? {
                ...c,
                ...patch,
                weight: patch.weight !== undefined ? clampWeight(patch.weight) : c.weight,
              }
            : c
        ),
      }));
    },
    []
  );

  const deleteCriterion = useCallback(
    (criterionId: string) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        criteria: prev.criteria.filter((c) => c.id !== criterionId),
        scores: prev.scores.filter((sc) => sc.criterionId !== criterionId),
      }));
      notify('Criterion removed.');
    },
    [notify]
  );

  const setDecisionScore = useCallback(
    (problemId: string, solutionId: string, criterionId: string, rawScore: number) => {
      const score = clampScore(rawScore);
      const now = new Date().toISOString();
      setState((prev) => {
        const idx = prev.scores.findIndex(
          (s) => s.solutionId === solutionId && s.criterionId === criterionId
        );
        if (idx >= 0) {
          const updated = [...prev.scores];
          updated[idx] = { ...updated[idx], score, updatedAt: now };
          return { ...prev, isSampleData: false, scores: updated };
        }
        return {
          ...prev,
          isSampleData: false,
          scores: [
            ...prev.scores,
            {
              id: generateId('sc'),
              problemId,
              solutionId,
              criterionId,
              userId: prev.user.id,
              score,
              notes: '',
              updatedAt: now,
            },
          ],
        };
      });
    },
    []
  );

  const selectFinalDecision = useCallback(
    (problemId: string, solutionId: string, rationale: string) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        problems: prev.problems.map((p) =>
          p.id === problemId
            ? {
                ...p,
                selectedSolutionId: solutionId,
                decisionRationale: rationale.trim(),
                decidedAt: now,
                status: p.status === 'improve' ? 'improve' : 'decide',
                updatedAt: now,
              }
            : p
        ),
      }));
      notify('Final decision recorded.');
    },
    [notify]
  );

  const createActionPlan = useCallback(
    (payload: {
      problemId: string;
      solutionId: string | null;
      title: string;
      objective: string;
      targetDate: string;
      initialMilestoneTitle?: string;
    }) => {
      const now = new Date().toISOString();
      const planId = generateId('plan');
      const plan: ActionPlan = {
        id: planId,
        problemId: payload.problemId,
        solutionId: payload.solutionId,
        userId: state.user.id,
        title: payload.title.trim(),
        objective: payload.objective.trim(),
        status: 'active',
        targetDate: payload.targetDate,
        createdAt: now,
        updatedAt: now,
      };
      const milestones: Milestone[] = payload.initialMilestoneTitle?.trim()
        ? [
            {
              id: generateId('ms'),
              planId,
              userId: state.user.id,
              title: payload.initialMilestoneTitle.trim(),
              dueDate: payload.targetDate,
              orderIndex: 1,
              createdAt: now,
            },
          ]
        : [];
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        actionPlans: [plan, ...prev.actionPlans],
        milestones: [...prev.milestones, ...milestones],
        problems: prev.problems.map((p) =>
          p.id === payload.problemId ? { ...p, status: 'execute', updatedAt: now } : p
        ),
      }));
      notify('Action plan created.');
      return planId;
    },
    [notify, state.user.id]
  );

  const updateActionPlanStatus = useCallback(
    (planId: string, status: ActionPlan['status']) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const plan = prev.actionPlans.find((ap) => ap.id === planId);
        return {
          ...prev,
          isSampleData: false,
          actionPlans: prev.actionPlans.map((ap) =>
            ap.id === planId ? { ...ap, status, updatedAt: now } : ap
          ),
          problems:
            status === 'completed' && plan
              ? prev.problems.map((p) =>
                  p.id === plan.problemId ? { ...p, status: 'improve', updatedAt: now } : p
                )
              : prev.problems,
        };
      });
      notify(`Action plan marked ${status}.`);
    },
    [notify]
  );

  const deleteActionPlan = useCallback(
    (planId: string) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        actionPlans: prev.actionPlans.filter((ap) => ap.id !== planId),
        milestones: prev.milestones.filter((m) => m.planId !== planId),
        tasks: prev.tasks.filter((t) => t.planId !== planId),
      }));
      notify('Action plan deleted.');
    },
    [notify]
  );

  const addMilestone = useCallback(
    (planId: string, title: string, dueDate: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      setState((prev) => {
        const existing = prev.milestones.filter((m) => m.planId === planId);
        const ms: Milestone = {
          id: generateId('ms'),
          planId,
          userId: prev.user.id,
          title: trimmed,
          dueDate,
          orderIndex: existing.length + 1,
          createdAt: now,
        };
        return { ...prev, isSampleData: false, milestones: [...prev.milestones, ms] };
      });
      notify('Milestone added.');
    },
    [notify]
  );

  const deleteMilestone = useCallback(
    (milestoneId: string) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        milestones: prev.milestones.filter((m) => m.id !== milestoneId),
        tasks: prev.tasks.map((t) =>
          t.milestoneId === milestoneId ? { ...t, milestoneId: null } : t
        ),
      }));
      notify('Milestone removed.');
    },
    [notify]
  );

  const addTask = useCallback(
    (payload: {
      planId: string;
      milestoneId: string | null;
      title: string;
      notes: string;
      priority: PriorityLevel;
      dueDate: string;
    }) => {
      const now = new Date().toISOString();
      const task: Task = {
        id: generateId('tsk'),
        planId: payload.planId,
        milestoneId: payload.milestoneId,
        userId: state.user.id,
        title: payload.title.trim(),
        notes: payload.notes.trim(),
        priority: payload.priority,
        dueDate: payload.dueDate,
        completed: false,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        tasks: [task, ...prev.tasks],
      }));
      notify('Task added.');
    },
    [notify, state.user.id]
  );

  const toggleTask = useCallback((taskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      isSampleData: false,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? now : null,
              updatedAt: now,
            }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
      notify('Task removed.');
    },
    [notify]
  );

  const saveOutcome = useCallback(
    (payload: {
      problemId: string;
      planId: string | null;
      rating: number;
      resultSummary: string;
      lessonsLearned: string;
      nextImprovement: string;
    }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const existingIdx = prev.outcomes.findIndex((o) => o.problemId === payload.problemId);
        let outcomes: OutcomeRecord[];
        if (existingIdx >= 0) {
          outcomes = [...prev.outcomes];
          outcomes[existingIdx] = {
            ...outcomes[existingIdx],
            ...payload,
            recordedAt: now,
          };
        } else {
          outcomes = [
            {
              id: generateId('out'),
              userId: prev.user.id,
              ...payload,
              recordedAt: now,
            },
            ...prev.outcomes,
          ];
        }
        return {
          ...prev,
          isSampleData: false,
          outcomes,
          problems: prev.problems.map((p) =>
            p.id === payload.problemId ? { ...p, status: 'improve' as ProblemStatus, updatedAt: now } : p
          ),
        };
      });
      notify('Outcome and lessons recorded.');
    },
    [notify]
  );

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'fullName' | 'email' | 'focusArea'>>) => {
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, ...patch, updatedAt: new Date().toISOString() },
      }));
      notify('Profile settings saved.');
    },
    [notify]
  );

  const updatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
    },
    []
  );

  const exportBackup = useCallback(() => {
    const content = exportWorkspaceJson(state);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifepilot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Workspace backup downloaded.');
  }, [notify, state]);

  const importBackup = useCallback(
    (rawJson: string) => {
      try {
        const imported = parseImportedWorkspace(rawJson);
        setState(imported);
        notify('Workspace backup imported.');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to import backup file.', 'error');
        return false;
      }
    },
    [notify]
  );

  const loadSampleData = useCallback(() => {
    setState(createSampleState());
    notify('Sample workspace loaded.');
  }, [notify]);

  const clearAllData = useCallback(() => {
    setState((prev) => ({
      ...createEmptyState(),
      user: prev.user,
      preferences: prev.preferences,
    }));
    notify('All workspace records cleared.');
  }, [notify]);

  return {
    state,
    toast,
    dismissToast,
    notify,
    addProblem,
    updateProblem,
    deleteProblem,
    addConstraint,
    deleteConstraint,
    addSolution,
    updateSolution,
    deleteSolution,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    setDecisionScore,
    selectFinalDecision,
    createActionPlan,
    updateActionPlanStatus,
    deleteActionPlan,
    addMilestone,
    deleteMilestone,
    addTask,
    toggleTask,
    deleteTask,
    saveOutcome,
    updateProfile,
    updatePreferences,
    exportBackup,
    importBackup,
    loadSampleData,
    clearAllData,
  };
}
