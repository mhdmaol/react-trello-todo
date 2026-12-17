import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  COLOR_LABEL_OPTIONS,
  type ColorLabel,
  type Task,
  type UpdateTaskInput,
} from '../types';

interface TaskEditModalProps {
  task: Task;
  onClose: () => void;
  onSave: (taskId: number, updates: UpdateTaskInput) => Promise<void>;
}

export function TaskEditModal({
  task,
  onClose,
  onSave,
}: TaskEditModalProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [colorLabel, setColorLabel] = useState<ColorLabel | null>(
    task.colorLabel,
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Task title cannot be empty.');
      return;
    }
    if (trimmedTitle.length > 255) {
      setValidationError('Task title must be 255 characters or fewer.');
      return;
    }

    const trimmedDescription = description.trim();
    const normalizedDescription =
      trimmedDescription.length > 0 ? trimmedDescription : null;

    setSaving(true);
    setValidationError(null);
    try {
      await onSave(task.id, {
        title: trimmedTitle,
        description: normalizedDescription,
        colorLabel,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      data-testid="task-edit-backdrop"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-task-heading"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2
            id="edit-task-heading"
            className="text-base font-semibold text-slate-900"
          >
            Edit Task
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-300"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="edit-task-title"
              className="block text-sm font-medium text-slate-700"
            >
              Title
            </label>
            <input
              ref={titleInputRef}
              id="edit-task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationError) setValidationError(null);
              }}
              maxLength={255}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:py-2 sm:text-sm"
            />
            {validationError && (
              <p className="mt-1.5 text-xs text-red-600" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-task-description"
              className="block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="edit-task-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add optional details..."
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:py-2 sm:text-sm"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">
              Color Label
            </span>
            <div
              role="radiogroup"
              aria-label="Color Label"
              className="mt-2 flex flex-wrap items-center gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={colorLabel === null}
                onClick={() => setColorLabel(null)}
                className={`touch-manipulation rounded-lg border px-3 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500 sm:px-2.5 sm:py-1 ${
                  colorLabel === null
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                None
              </button>
              {COLOR_LABEL_OPTIONS.map((option) => {
                const selected = colorLabel === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={option.label}
                    title={option.label}
                    onClick={() => setColorLabel(option.value)}
                    className={`h-9 w-9 touch-manipulation rounded-full transition focus:outline-none focus:ring-2 focus:ring-offset-2 sm:h-7 sm:w-7 ${option.swatchClass} ${
                      selected
                        ? `ring-2 ring-offset-2 ${option.ringClass} scale-110`
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 sm:min-h-0 sm:px-3.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] touch-manipulation rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:opacity-50 sm:min-h-0"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
