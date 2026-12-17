import { useEffect, useRef, useState, type FormEvent } from 'react';

interface AddSectionModalProps {
  onClose: () => void;
  onCreate: (title: string) => Promise<void>;
}

export function AddSectionModal({ onClose, onCreate }: AddSectionModalProps) {
  const [title, setTitle] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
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
    const trimmed = title.trim();
    if (!trimmed) {
      setValidationError('Section title cannot be empty.');
      return;
    }
    if (trimmed.length > 100) {
      setValidationError('Section title must be 100 characters or fewer.');
      return;
    }

    setSubmitting(true);
    setValidationError(null);
    try {
      await onCreate(trimmed);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-section-title"
        className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-xl sm:p-6"
      >
        <h2
          id="add-section-title"
          className="text-base font-semibold text-slate-900"
        >
          Add Section
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="new-section-title"
              className="block text-sm font-medium text-slate-700"
            >
              Section title
            </label>
            <input
              ref={inputRef}
              id="new-section-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g. Errands"
              maxLength={100}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:py-2 sm:text-sm"
            />
            {validationError && (
              <p className="mt-1.5 text-xs text-red-600" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 sm:min-h-0 sm:px-3.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] touch-manipulation rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:opacity-50 sm:min-h-0 sm:px-3.5"
            >
              {submitting ? 'Adding...' : 'Create Section'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
