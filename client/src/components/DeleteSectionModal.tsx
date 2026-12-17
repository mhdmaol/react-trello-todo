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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-section-title"
        className="w-full max-w-md rounded-t-3xl border border-[#E7E0D5] bg-[#FDFBF7] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_20px_50px_rgba(56,43,31,0.16)] sm:rounded-[20px] sm:p-6"
      >
        <h2
          id="delete-section-title"
          className="font-display text-2xl font-normal text-[#1C1917]"
        >
          Delete Section &ldquo;{section.title}&rdquo;?
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#78716C]">
          This Section currently contains{' '}
          <span className="font-semibold text-[#1C1917]">
            {taskCount} {taskWord}
          </span>
          . Deleting it will permanently remove the Section and all {taskCount}{' '}
          {taskWord} inside it.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="min-h-[44px] touch-manipulation rounded-full bg-[#F2ECE3] px-5 py-2 text-sm font-medium text-[#44403C] transition hover:bg-[#E7E0D5] focus:outline-none focus:ring-2 focus:ring-[#292524]/20 sm:min-h-0 sm:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="min-h-[44px] touch-manipulation rounded-full bg-[#DC5347] px-5 py-2 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#C44539] focus:outline-none focus:ring-2 focus:ring-[#DC5347] focus:ring-offset-2 focus:ring-offset-[#FDFBF7] disabled:opacity-50 sm:min-h-0 sm:px-4"
          >
            {deleting ? 'Deleting...' : 'Delete Section'}
          </button>
        </div>
      </div>
    </div>
  );
}
