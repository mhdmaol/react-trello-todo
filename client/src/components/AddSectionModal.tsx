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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-section-title"
        className="w-full max-w-md rounded-t-3xl border border-[#E7E0D5] bg-[#FDFBF7] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_20px_50px_rgba(56,43,31,0.16)] sm:rounded-[20px] sm:p-6"
      >
        <h2
          id="add-section-title"
          className="font-display text-2xl font-normal text-[#1C1917]"
        >
          Add Section
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="new-section-title"
              className="block text-xs font-semibold tracking-wide text-[#57534E] uppercase"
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
              className="mt-1.5 w-full rounded-xl border border-[#E2DACD] bg-[#F7F3EC] px-3.5 py-2.5 text-base text-[#1C1917] placeholder:text-[#8C837A] transition focus:border-[#A89F94] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#292524]/10 sm:py-2 sm:text-sm"
            />
            {validationError && (
              <p className="mt-1.5 text-xs text-[#DC5347]" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] touch-manipulation rounded-full bg-[#F2ECE3] px-5 py-2 text-sm font-medium text-[#44403C] transition hover:bg-[#E7E0D5] focus:outline-none focus:ring-2 focus:ring-[#292524]/20 sm:min-h-0 sm:px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] touch-manipulation rounded-full bg-[#292524] px-5 py-2 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#292524] focus:ring-offset-2 focus:ring-offset-[#FDFBF7] disabled:opacity-50 sm:min-h-0 sm:px-4"
            >
              {submitting ? 'Adding...' : 'Create Section'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
