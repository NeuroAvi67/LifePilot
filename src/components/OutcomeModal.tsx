import { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import type { OutcomeRecord } from '../types/lifepilot';
import { validateOutcomeInput } from '../utils/validation';

interface OutcomeModalProps {
  open: boolean;
  problemId: string;
  problemTitle: string;
  planId: string | null;
  existing?: OutcomeRecord | null;
  onClose: () => void;
  onSave: (payload: {
    problemId: string;
    planId: string | null;
    rating: number;
    resultSummary: string;
    lessonsLearned: string;
    nextImprovement: string;
  }) => void;
}

export function OutcomeModal({
  open,
  problemId,
  problemTitle,
  planId,
  existing,
  onClose,
  onSave,
}: OutcomeModalProps) {
  const [rating, setRating] = useState(4);
  const [resultSummary, setResultSummary] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [nextImprovement, setNextImprovement] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setRating(existing?.rating ?? 4);
    setResultSummary(existing?.resultSummary ?? '');
    setLessonsLearned(existing?.lessonsLearned ?? '');
    setNextImprovement(existing?.nextImprovement ?? '');
    setErrors({});
  }, [existing, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateOutcomeInput({ resultSummary, lessonsLearned, rating });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onSave({
      problemId,
      planId,
      rating,
      resultSummary: resultSummary.trim(),
      lessonsLearned: lessonsLearned.trim(),
      nextImprovement: nextImprovement.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? 'Edit outcome & lessons' : 'Record outcome & lessons'}
      subtitle={problemTitle}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Outcome rating (1–5) *
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className={`h-9 w-9 rounded-lg font-mono text-sm font-semibold tabular-nums transition-colors ${
                  rating === value
                    ? 'lp-gradient-brand text-white'
                    : 'border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] text-[var(--lp-text)] hover:bg-[var(--lp-surface)]'
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="out-summary" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Actual result *
          </label>
          <textarea
            id="out-summary"
            rows={3}
            value={resultSummary}
            onChange={(e) => {
              setResultSummary(e.target.value);
              if (errors.resultSummary) setErrors((p) => ({ ...p, resultSummary: '' }));
            }}
            placeholder="What happened compared to your desired outcome?"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
          {errors.resultSummary && <p className="mt-1 text-xs text-rose-500">{errors.resultSummary}</p>}
        </div>

        <div>
          <label htmlFor="out-lessons" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Lessons learned *
          </label>
          <textarea
            id="out-lessons"
            rows={3}
            value={lessonsLearned}
            onChange={(e) => {
              setLessonsLearned(e.target.value);
              if (errors.lessonsLearned) setErrors((p) => ({ ...p, lessonsLearned: '' }));
            }}
            placeholder="What worked well, and what assumptions turned out differently?"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
          {errors.lessonsLearned && (
            <p className="mt-1 text-xs text-rose-500">{errors.lessonsLearned}</p>
          )}
        </div>

        <div>
          <label htmlFor="out-next" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Next improvement (optional)
          </label>
          <input
            id="out-next"
            type="text"
            value={nextImprovement}
            onChange={(e) => setNextImprovement(e.target.value)}
            placeholder="What would you adjust next time?"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] lp-focus"
          />
        </div>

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
            Save Outcome
          </button>
        </div>
      </form>
    </Modal>
  );
}
