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
  /** Resolves true when the Task was saved, false when it failed. */
  onSave: (taskId: number, updates: UpdateTaskInput) => Promise<boolean>;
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
  const savingRef = useRef(false);
  savingRef.current = saving;

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !savingRef.current) {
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
    const ok = await onSave(task.id, {
      title: trimmedTitle,
      description: normalizedDescription,
      colorLabel,
    });
    setSaving(false);
    // Keep the modal (and the user's edits) open when the save fails, so the
    // error banner isn't the only trace of what they typed.
    if (ok) onClose();
  }

  return (
    <div
      data-testid="task-edit-backdrop"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-task-heading"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#E7E0D5] bg-[#FDFBF7] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_20px_50px_rgba(56,43,31,0.16)] sm:rounded-[20px] sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2
            id="edit-task-heading"
            className="font-display text-2xl font-normal text-[#1C1917]"
          >
            Edit Task
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-[#8C837A] transition hover:bg-[#F2ECE3] hover:text-[#292524] focus:outline-none focus:ring-2 focus:ring-[#292524]/20"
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
              className="block text-xs font-semibold tracking-wide text-[#57534E] uppercase"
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
              className="mt-1.5 w-full rounded-xl border border-[#E2DACD] bg-[#F7F3EC] px-3.5 py-2.5 text-base text-[#1C1917] placeholder:text-[#8C837A] transition focus:border-[#A89F94] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#292524]/10 sm:py-2 sm:text-sm"
            />
            {validationError && (
              <p className="mt-1.5 text-xs text-[#DC5347]" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-task-description"
              className="block text-xs font-semibold tracking-wide text-[#57534E] uppercase"
            >
              Description
            </label>
            <textarea
              id="edit-task-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add optional details..."
              className="mt-1.5 w-full resize-y rounded-xl border border-[#E2DACD] bg-[#F7F3EC] px-3.5 py-2.5 text-base text-[#1C1917] placeholder:text-[#8C837A] transition focus:border-[#A89F94] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#292524]/10 sm:py-2 sm:text-sm"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold tracking-wide text-[#57534E] uppercase">
              Color Label
            </span>
            <div
              role="radiogroup"
              aria-label="Color Label"
              className="mt-2.5 flex flex-wrap items-center gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={colorLabel === null}
                onClick={() => setColorLabel(null)}
                className={`touch-manipulation rounded-full border px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-[#292524]/25 sm:px-3 sm:py-1 ${
                  colorLabel === null
                    ? 'border-[#292524] bg-[#292524] text-[#FAF8F5]'
                    : 'border-[#E2DACD] bg-[#F2ECE3] text-[#44403C] hover:bg-[#E7E0D5]'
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
                    className={`h-9 w-9 touch-manipulation rounded-full transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#FDFBF7] sm:h-7 sm:w-7 ${option.swatchClass} ${
                      selected
                        ? `ring-2 ring-offset-2 ring-offset-[#FDFBF7] ${option.ringClass} scale-110`
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EAE3D9] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] touch-manipulation rounded-full bg-[#F2ECE3] px-5 py-2 text-sm font-medium text-[#44403C] transition hover:bg-[#E7E0D5] focus:outline-none focus:ring-2 focus:ring-[#292524]/20 sm:min-h-0 sm:px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] touch-manipulation rounded-full bg-[#292524] px-5 py-2 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#292524] focus:ring-offset-2 focus:ring-offset-[#FDFBF7] disabled:opacity-50 sm:min-h-0"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
