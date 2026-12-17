import { validationError } from './errors.js';
import { COLOR_LABELS, type ColorLabel } from './types.js';

const COLOR_LABEL_SET = new Set<string>(COLOR_LABELS);

export function ensurePlainObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw validationError('Request body must be a JSON object');
  }
  return body as Record<string, unknown>;
}

export function parsePositiveIntId(raw: string, field = 'id'): number {
  if (!/^[1-9]\d*$/.test(raw)) {
    throw validationError(`Invalid ${field}: must be a positive integer`, {
      [field]: 'Must be a positive integer',
    });
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw validationError(`Invalid ${field}: must be a positive integer`, {
      [field]: 'Must be a positive integer',
    });
  }
  return value;
}

export function validatePositiveInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw validationError(`Invalid ${field}: must be a positive integer`, {
      [field]: 'Must be a positive integer',
    });
  }
  return value;
}

export function validateTitle(
  value: unknown,
  maxLength: number,
  field = 'title',
): string {
  if (typeof value !== 'string') {
    throw validationError(`Invalid ${field}: must be a string`, {
      [field]: 'Must be a non-empty string',
    });
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw validationError(`Invalid ${field}: cannot be empty`, {
      [field]: 'Cannot be empty',
    });
  }
  if (trimmed.length > maxLength) {
    throw validationError(
      `Invalid ${field}: must be at most ${maxLength} characters`,
      {
        [field]: `Must be at most ${maxLength} characters`,
      },
    );
  }
  return trimmed;
}

export function validateDescription(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw validationError('Invalid description: must be a string or null', {
      description: 'Must be a string or null',
    });
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function validateColorLabel(value: unknown): ColorLabel | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string' || !COLOR_LABEL_SET.has(value)) {
    throw validationError(
      `Invalid colorLabel: must be one of ${COLOR_LABELS.join(', ')} or null`,
      {
        colorLabel: `Must be one of ${COLOR_LABELS.join(', ')} or null`,
      },
    );
  }
  return value as ColorLabel;
}

export function validateBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw validationError(`Invalid ${field}: must be a boolean`, {
      [field]: 'Must be a boolean',
    });
  }
  return value;
}

export function validateSectionIdArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    throw validationError('Invalid sectionIds: must be an array of positive integers', {
      sectionIds: 'Must be an array of positive integers',
    });
  }

  const seen = new Set<number>();
  const result: number[] = [];

  for (const item of value) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item <= 0) {
      throw validationError('Invalid sectionIds: every entry must be a positive integer', {
        sectionIds: 'Every entry must be a positive integer',
      });
    }
    if (seen.has(item)) {
      throw validationError('Invalid sectionIds: duplicate Section IDs are not allowed', {
        sectionIds: 'Must not contain duplicate IDs',
      });
    }
    seen.add(item);
    result.push(item);
  }

  return result;
}
