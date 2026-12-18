import { useEffect, useState } from 'react';
import type { Problem, Solution } from '../../types/lifepilot';
import { Modal } from '../../components/Modal';

interface ActionPlanModalProps {
  open: boolean;
  problems: Problem[];
  solutions: Solution[];
  defaultProblemId?: string | null;
  onClose: () => void;
  onCreate: (payload: {
    problemId: string;
    solutionId: string | null;
    title: string;
    objective: string;
    targetDate: string;
    initialMilestoneTitle?: string;
  }) => void;
}

export function ActionPlanModal({
  open,
  problems,
  solutions,
  defaultProblemId,
  onClose,
  onCreate,
}: ActionPlanModalProps) {
  const [problemId, setProblemId] = useState('');
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('Phase 1: Initial setup');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const targetProb = problems.find((p) => p.id === defaultProblemId) ?? problems[0];
    setProblemId(targetProb?.id ?? '');
    const chosenSol = targetProb?.selectedSolutionId
      ? solutions.find((s) => s.id === targetProb.selectedSolutionId)
      : null;
    setTitle(chosenSol ? `Execute: ${chosenSol.title}` : targetProb ? `Plan for ${targetProb.title.slice(0, 42)}` : '');
    setObjective(targetProb?.desiredOutcome ?? '');
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setTargetDate(nextMonth);
    setMilestoneTitle('Phase 1: First milestone');
    setError(null);
  }, [defaultProblemId, open, problems, solutions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemId) {
      setError('Select a problem for this action plan.');
      return;
    }
    if (!title.trim()) {
      setError('Enter a plan title.');
      return;
    }
    const prob = problems.find((p) => p.id === problemId);
    onCreate({
      problemId,
      solutionId: prob?.selectedSolutionId ?? null,
      title,
      objective: objective || prob?.desiredOutcome || '',
      targetDate,
      initialMilestoneTitle: milestoneTitle,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create action plan"
      subtitle="Convert your decision into milestones, tasks, and target dates."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="plan-prob" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Linked problem *
          </label>
          <select
            id="plan-prob"
            value={problemId}
            onChange={(e) => setProblemId(e.target.value)}
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)]"
          >
            {problems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="plan-title" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Plan title *
          </label>
          <input
            id="plan-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., 30-day hybrid commute pilot"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
        </div>

        <div>
          <label htmlFor="plan-obj" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Objective
          </label>
          <textarea
            id="plan-obj"
            rows={2}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="plan-date" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Target completion date
            </label>
            <input
              id="plan-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 font-mono text-xs text-[var(--lp-text)]"
            />
          </div>
          <div>
            <label htmlFor="plan-ms" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Initial milestone
            </label>
            <input
              id="plan-ms"
              type="text"
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)]"
            />
          </div>
        </div>

        {error && <p className="text-xs text-rose-500">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--lp-border)] px-4 py-2 text-sm font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg lp-gradient-brand px-4 py-2 text-sm font-medium text-white hover:opacity-95"
          >
            Create Plan
          </button>
        </div>
      </form>
    </Modal>
  );
}
