import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  ConstraintCategory,
  PriorityLevel,
  Problem,
  ProblemComponent,
} from '../../types/lifepilot';
import { Modal } from '../../components/Modal';
import { generateId, parseMultilineList } from '../../utils/decisionMath';
import { validateProblemInput } from '../../utils/validation';

interface ProblemModalProps {
  open: boolean;
  editingProblem?: Problem | null;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    desiredOutcome: string;
    category: string;
    priority: PriorityLevel;
    components: ProblemComponent[];
    missingInformation: string[];
    constraints: { label: string; category: ConstraintCategory; severity: 'soft' | 'hard' }[];
  }) => void;
  onUpdate?: (
    problemId: string,
    patch: Partial<
      Pick<
        Problem,
        | 'title'
        | 'description'
        | 'desiredOutcome'
        | 'category'
        | 'priority'
        | 'components'
        | 'missingInformation'
      >
    >
  ) => void;
}

const CATEGORIES = ['General', 'Lifestyle', 'Finance', 'Career', 'Growth', 'Health', 'Home', 'Relationships'];

export function ProblemModal({
  open,
  editingProblem,
  onClose,
  onCreate,
  onUpdate,
}: ProblemModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [category, setCategory] = useState('Lifestyle');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [missingInfoText, setMissingInfoText] = useState('');
  const [components, setComponents] = useState<ProblemComponent[]>([]);
  const [newCompLabel, setNewCompLabel] = useState('');
  const [newConstraintLabel, setNewConstraintLabel] = useState('');
  const [newConstraintCategory, setNewConstraintCategory] = useState<ConstraintCategory>('budget');
  const [newConstraintSeverity, setNewConstraintSeverity] = useState<'soft' | 'hard'>('hard');
  const [constraints, setConstraints] = useState<
    { label: string; category: ConstraintCategory; severity: 'soft' | 'hard' }[]
  >([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingProblem) {
      setTitle(editingProblem.title);
      setDescription(editingProblem.description);
      setDesiredOutcome(editingProblem.desiredOutcome);
      setCategory(editingProblem.category);
      setPriority(editingProblem.priority);
      setComponents(editingProblem.components);
      setMissingInfoText(editingProblem.missingInformation.join('\n'));
      setConstraints([]);
    } else {
      setTitle('');
      setDescription('');
      setDesiredOutcome('');
      setCategory('Lifestyle');
      setPriority('medium');
      setComponents([]);
      setMissingInfoText('');
      setConstraints([]);
    }
    setNewCompLabel('');
    setNewConstraintLabel('');
    setErrors({});
  }, [editingProblem, open]);

  const handleAddComponent = () => {
    const trimmed = newCompLabel.trim();
    if (!trimmed) return;
    setComponents((prev) => [
      ...prev,
      { id: generateId('cmp'), label: trimmed, notes: '', missingInfo: '' },
    ]);
    setNewCompLabel('');
  };

  const handleAddConstraint = () => {
    const trimmed = newConstraintLabel.trim();
    if (!trimmed) return;
    setConstraints((prev) => [
      ...prev,
      { label: trimmed, category: newConstraintCategory, severity: newConstraintSeverity },
    ]);
    setNewConstraintLabel('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProblemInput({ title, description, desiredOutcome });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const parsedMissing = parseMultilineList(missingInfoText);
    if (editingProblem && onUpdate) {
      onUpdate(editingProblem.id, {
        title: title.trim(),
        description: description.trim(),
        desiredOutcome: desiredOutcome.trim(),
        category,
        priority,
        components,
        missingInformation: parsedMissing,
      });
    } else {
      onCreate({
        title,
        description,
        desiredOutcome,
        category,
        priority,
        components,
        missingInformation: parsedMissing,
        constraints,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingProblem ? 'Edit problem' : 'Create new problem'}
      subtitle="Define the challenge clearly before generating solutions."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="prob-title" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Problem title *
          </label>
          <input
            id="prob-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
            }}
            placeholder="e.g., Cut weekly grocery costs without sacrificing nutrition"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] placeholder:text-[var(--lp-text-muted)]/70 lp-focus"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prob-category" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Category
            </label>
            <select
              id="prob-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] lp-focus"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prob-priority" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Priority
            </label>
            <select
              id="prob-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] lp-focus"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="prob-desc" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Detailed description *
          </label>
          <textarea
            id="prob-desc"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
            }}
            placeholder="Describe what is happening, what triggers it, and why it matters now."
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] placeholder:text-[var(--lp-text-muted)]/70 lp-focus"
          />
          {errors.description && <p className="mt-1 text-xs text-rose-500">{errors.description}</p>}
        </div>

        <div>
          <label htmlFor="prob-outcome" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Desired outcome *
          </label>
          <input
            id="prob-outcome"
            type="text"
            value={desiredOutcome}
            onChange={(e) => {
              setDesiredOutcome(e.target.value);
              if (errors.desiredOutcome) setErrors((prev) => ({ ...prev, desiredOutcome: '' }));
            }}
            placeholder="e.g., Reduce monthly spend by $250 while keeping 30-min weekday dinners."
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--lp-text)] placeholder:text-[var(--lp-text-muted)]/70 lp-focus"
          />
          {errors.desiredOutcome && (
            <p className="mt-1 text-xs text-rose-500">{errors.desiredOutcome}</p>
          )}
        </div>

        {/* Components */}
        <div className="pt-2 border-t border-[var(--lp-border)]">
          <label htmlFor="prob-comp" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Sub-components (break it down)
          </label>
          <div className="flex gap-2">
            <input
              id="prob-comp"
              type="text"
              value={newCompLabel}
              onChange={(e) => setNewCompLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddComponent();
                }
              }}
              placeholder="e.g., Audit weekly store receipts"
              className="flex-1 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)] lp-focus"
            />
            <button
              type="button"
              onClick={handleAddComponent}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--lp-border)] px-3 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
          {components.length > 0 && (
            <ul className="mt-2.5 space-y-1.5">
              {components.map((cmp) => (
                <li
                  key={cmp.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[var(--lp-surface-elevated)] px-3 py-1.5 text-sm"
                >
                  <span className="truncate text-[var(--lp-text)]">{cmp.label}</span>
                  <button
                    type="button"
                    onClick={() => setComponents((prev) => prev.filter((item) => item.id !== cmp.id))}
                    aria-label={`Remove component ${cmp.label}`}
                    className="text-[var(--lp-text-muted)] hover:text-rose-500 p-0.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Initial constraints on create */}
        {!editingProblem && (
          <div className="pt-2 border-t border-[var(--lp-border)]">
            <label htmlFor="prob-con" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
              Initial constraints
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                id="prob-con"
                type="text"
                value={newConstraintLabel}
                onChange={(e) => setNewConstraintLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddConstraint();
                  }
                }}
                placeholder="e.g., Max $600 budget"
                className="sm:col-span-6 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3 py-2 text-sm text-[var(--lp-text)] lp-focus"
              />
              <select
                aria-label="Constraint category"
                value={newConstraintCategory}
                onChange={(e) => setNewConstraintCategory(e.target.value as ConstraintCategory)}
                className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2 py-2 text-xs text-[var(--lp-text)]"
              >
                <option value="budget">Budget</option>
                <option value="time">Time</option>
                <option value="resource">Resource</option>
                <option value="personal">Personal</option>
                <option value="external">External</option>
              </select>
              <select
                aria-label="Constraint severity"
                value={newConstraintSeverity}
                onChange={(e) => setNewConstraintSeverity(e.target.value as 'soft' | 'hard')}
                className="sm:col-span-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-2 py-2 text-xs text-[var(--lp-text)]"
              >
                <option value="hard">Hard</option>
                <option value="soft">Soft</option>
              </select>
              <button
                type="button"
                onClick={handleAddConstraint}
                className="sm:col-span-2 inline-flex items-center justify-center rounded-lg border border-[var(--lp-border)] px-3 py-2 text-xs font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)]"
              >
                Add
              </button>
            </div>
            {constraints.length > 0 && (
              <ul className="mt-2.5 space-y-1.5">
                {constraints.map((c, idx) => (
                  <li
                    key={`${c.label}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--lp-surface-elevated)] px-3 py-1.5 text-sm"
                  >
                    <span className="truncate text-[var(--lp-text)]">
                      {c.label}
                      <span className="ml-2 text-xs text-[var(--lp-text-muted)]">
                        {c.category} · {c.severity}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setConstraints((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove constraint ${c.label}`}
                      className="text-[var(--lp-text-muted)] hover:text-rose-500 p-0.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div>
          <label htmlFor="prob-missing" className="block text-xs font-medium text-[var(--lp-text)] mb-1.5">
            Missing information (one per line)
          </label>
          <textarea
            id="prob-missing"
            rows={2}
            value={missingInfoText}
            onChange={(e) => setMissingInfoText(e.target.value)}
            placeholder="Questions or unknowns you still need to check"
            className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface-elevated)] px-3.5 py-2 text-sm text-[var(--lp-text)] placeholder:text-[var(--lp-text-muted)]/70 lp-focus"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--lp-border)]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--lp-border)] px-4 py-2 text-sm font-medium text-[var(--lp-text)] hover:bg-[var(--lp-surface-elevated)] whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg lp-gradient-brand px-4 py-2 text-sm font-medium text-white hover:opacity-95 whitespace-nowrap"
          >
            {editingProblem ? 'Save Changes' : 'Create Problem'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
