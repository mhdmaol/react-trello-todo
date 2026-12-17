import { useEffect, useState } from 'react';
import type { SectionWithTasks } from '../types';

interface DeleteSectionModalProps {
  section: SectionWithTasks;
  onClose: () => void;
  onConfirm: (sectionId: number) => Promise<void>;
}

export function DeleteSectionModal({
  section,
  onClose,
  onConfirm,
}: DeleteSectionModalProps) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const taskCount = section.tasks.length;
  const taskWord = taskCount === 1 ? 'Task' : 'Tasks';

  async function handleConfirm() {
    setDeleting(true);
    try {
      await onConfirm(section.id);
      onClose();
    } finally {
      setDeleting(false);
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
        aria-labelledby="delete-section-title"
        className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-xl sm:p-6"
      >
        <h2
          id="delete-section-title"
          className="text-base font-semibold text-slate-900"
        >
          Delete Section &ldquo;{section.title}&rdquo;?
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          This Section currently contains{' '}
          <span className="font-semibold text-slate-900">
            {taskCount} {taskWord}
          </span>
          . Deleting it will permanently remove the Section and all {taskCount}{' '}
          {taskWord} inside it.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 sm:min-h-0 sm:px-3.5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="min-h-[44px] touch-manipulation rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 sm:min-h-0 sm:px-3.5"
          >
            {deleting ? 'Deleting...' : 'Delete Section'}
          </button>
        </div>
      </div>
    </div>
  );
}
