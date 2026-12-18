import { useEffect, useState } from 'react';
import { Modal } from '../../components/Modal';

interface DecisionConfirmModalProps {
  open: boolean;
  solutionTitle: string;
  problemTitle: string;
  initialRationale: string;
  onClose: () => void;
  onConfirm: (rationale: string) => void;
}

export function DecisionConfirmModal({
  open,
  solutionTitle,
  problemTitle,
  initialRationale,
  onClose,
  onConfirm,
}: DecisionConfirmModalProps) {
  const [rationale, setRationale] = useState(initialRationale);

  useEffect(() => {
    if (open) {
      setRationale(initialRationale);
    }
  }, [initialRationale, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(rationale);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirm final decision"
      subtitle={`Selecting "${solutionTitle}" for "${problemTitle}"`}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="decision-rationale" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Decision rationale (optional note for future review)
          </label>
          <textarea
            id="decision-rationale"
            rows={3}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Record why you picked this option, including any manual judgment over the weighted ranking."
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] lp-focus"
          />
        </div>
        <div className="flex items-center justify-end gap-3">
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
            Lock In Decision
          </button>
        </div>
      </form>
    </Modal>
  );
}
