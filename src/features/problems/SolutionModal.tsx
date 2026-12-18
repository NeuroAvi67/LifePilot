import { useEffect, useState } from 'react';
import type { Solution } from '../../types/lifepilot';
import { Modal } from '../../components/Modal';
import { parseMultilineList } from '../../utils/decisionMath';
import { validateSolutionInput } from '../../utils/validation';

interface SolutionModalProps {
  open: boolean;
  problemId: string;
  editingSolution?: Solution | null;
  onClose: () => void;
  onCreate: (payload: {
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
  onUpdate: (
    solutionId: string,
    patch: Partial<Omit<Solution, 'id' | 'problemId' | 'userId' | 'createdAt'>>
  ) => void;
}

export function SolutionModal({
  open,
  problemId,
  editingSolution,
  onClose,
  onCreate,
  onUpdate,
}: SolutionModalProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [advantages, setAdvantages] = useState('');
  const [disadvantages, setDisadvantages] = useState('');
  const [requirements, setRequirements] = useState('');
  const [limitations, setLimitations] = useState('');
  const [estimatedEffort, setEstimatedEffort] = useState<'low' | 'medium' | 'high'>('medium');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingSolution) {
      setTitle(editingSolution.title);
      setSummary(editingSolution.summary);
      setAdvantages(editingSolution.advantages.join('\n'));
      setDisadvantages(editingSolution.disadvantages.join('\n'));
      setRequirements(editingSolution.requirements.join('\n'));
      setLimitations(editingSolution.limitations.join('\n'));
      setEstimatedEffort(editingSolution.estimatedEffort);
      setEstimatedCost(editingSolution.estimatedCost);
    } else {
      setTitle('');
      setSummary('');
      setAdvantages('');
      setDisadvantages('');
      setRequirements('');
      setLimitations('');
      setEstimatedEffort('medium');
      setEstimatedCost('');
    }
    setErrors({});
  }, [editingSolution, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSolutionInput({ title, summary });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    const payload = {
      title: title.trim(),
      summary: summary.trim(),
      advantages: parseMultilineList(advantages),
      disadvantages: parseMultilineList(disadvantages),
      requirements: parseMultilineList(requirements),
      limitations: parseMultilineList(limitations),
      estimatedEffort,
      estimatedCost: estimatedCost.trim() || 'Not estimated',
    };
    if (editingSolution) {
      onUpdate(editingSolution.id, payload);
    } else {
      onCreate({ problemId, ...payload });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSolution ? 'Edit solution' : 'Add custom solution'}
      subtitle="Document pros, cons, requirements, and practical limits clearly."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="sol-title" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Solution title *
          </label>
          <input
            id="sol-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
            }}
            placeholder="e.g., Meal-prep 4 lunches every Sunday"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] lp-focus"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title}</p>}
        </div>

        <div>
          <label htmlFor="sol-summary" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Approach summary *
          </label>
          <textarea
            id="sol-summary"
            rows={2}
            value={summary}
            onChange={(e) => {
              setSummary(e.target.value);
              if (errors.summary) setErrors((prev) => ({ ...prev, summary: '' }));
            }}
            placeholder="Explain briefly how this option works in practice."
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
          {errors.summary && <p className="mt-1 text-xs text-rose-500">{errors.summary}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sol-effort" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Estimated effort
            </label>
            <select
              id="sol-effort"
              value={estimatedEffort}
              onChange={(e) => setEstimatedEffort(e.target.value as 'low' | 'medium' | 'high')}
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)]"
            >
              <option value="low">Low effort</option>
              <option value="medium">Medium effort</option>
              <option value="high">High effort</option>
            </select>
          </div>
          <div>
            <label htmlFor="sol-cost" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Estimated cost / savings
            </label>
            <input
              id="sol-cost"
              type="text"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="e.g., $120/mo or $0 setup"
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] lp-focus"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sol-pros" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Advantages (one per line)
            </label>
            <textarea
              id="sol-pros"
              rows={3}
              value={advantages}
              onChange={(e) => setAdvantages(e.target.value)}
              placeholder="Lower monthly cost&#10;Easy to reverse"
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)] lp-focus"
            />
          </div>
          <div>
            <label htmlFor="sol-cons" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Disadvantages (one per line)
            </label>
            <textarea
              id="sol-cons"
              rows={3}
              value={disadvantages}
              onChange={(e) => setDisadvantages(e.target.value)}
              placeholder="Requires upfront prep time"
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)] lp-focus"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sol-req" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Requirements (one per line)
            </label>
            <textarea
              id="sol-req"
              rows={2}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Manager sign-off&#10;Basic toolset"
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)] lp-focus"
            />
          </div>
          <div>
            <label htmlFor="sol-lim" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Limitations (one per line)
            </label>
            <textarea
              id="sol-lim"
              rows={2}
              value={limitations}
              onChange={(e) => setLimitations(e.target.value)}
              placeholder="Depends on schedule flexibility"
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)] lp-focus"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--lp-border)]">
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
            {editingSolution ? 'Save Changes' : 'Add Solution'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
