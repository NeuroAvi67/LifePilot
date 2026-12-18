export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateProblemInput(input: {
  title: string;
  description: string;
  desiredOutcome: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Enter a clear title for this problem.';
  } else if (input.title.trim().length < 4) {
    errors.title = 'Title must be at least 4 characters.';
  }
  if (!input.description.trim()) {
    errors.description = 'Describe the situation so it can be analyzed.';
  }
  if (!input.desiredOutcome.trim()) {
    errors.desiredOutcome = 'State the outcome you want to achieve.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSolutionInput(input: {
  title: string;
  summary: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Enter a name for this solution option.';
  }
  if (!input.summary.trim()) {
    errors.summary = 'Summarize how this approach works.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCriterionInput(input: {
  name: string;
  weight: number;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) {
    errors.name = 'Criterion name is required.';
  }
  if (!Number.isFinite(input.weight) || input.weight < 1 || input.weight > 100) {
    errors.weight = 'Weight must be between 1 and 100.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateTaskInput(input: {
  title: string;
  dueDate: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Task title is required.';
  }
  if (input.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) {
    errors.dueDate = 'Use a valid YYYY-MM-DD date.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateOutcomeInput(input: {
  resultSummary: string;
  lessonsLearned: string;
  rating: number;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.resultSummary.trim()) {
    errors.resultSummary = 'Summarize what actually happened.';
  }
  if (!input.lessonsLearned.trim()) {
    errors.lessonsLearned = 'Capture at least one lesson learned.';
  }
  if (!Number.isFinite(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = 'Select a rating between 1 and 5.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
