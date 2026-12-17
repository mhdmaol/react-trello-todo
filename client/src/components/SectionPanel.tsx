import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { SectionWithTasks, Task } from '../types';
import { TaskItem, TaskItemContent } from './TaskItem';

interface SectionPanelProps {
  section: SectionWithTasks;
  visibleTasks: Task[];
  isSearching: boolean;
  isTaskDropTarget: boolean;
  isSectionDropTarget: boolean;
  onRenameSection: (sectionId: number, title: string) => Promise<void>;
  onRequestDeleteSection: (section: SectionWithTasks) => void;
  onCreateTask: (sectionId: number, title: string) => Promise<boolean>;
  onToggleTaskComplete: (task: Task) => void;
  onSelectTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
}

export function SectionPanelOverlay({
  section,
  visibleTasks,
}: {
  section: SectionWithTasks;
  visibleTasks: Task[];
}) {
  return (
    <div className="flex w-80 max-w-[90vw] shrink-0 flex-col rounded-[20px] border border-[#C9C0B5] bg-[#FDFBF7] p-4 shadow-[0_14px_34px_rgba(56,43,31,0.14)] ring-2 ring-[#292524]/10">
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-[#B8AFA4]" aria-hidden="true">
            ⋮⋮
          </span>
          <h2 className="truncate text-sm font-semibold text-[#292524]">
            {section.title}
          </h2>
          <span className="rounded-full bg-[#F2ECE3] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
            {section.tasks.length}
          </span>
        </div>
      </div>
      <div className="mt-1 space-y-2.5">
        {visibleTasks.slice(0, 4).map((task) => (
          <TaskItemContent key={task.id} task={task} />
        ))}
        {visibleTasks.length > 4 && (
          <p className="text-center text-xs text-[#8C837A]">
            +{visibleTasks.length - 4} more Tasks
          </p>
        )}
      </div>
    </div>
  );
}

export function SectionPanel({
  section,
  visibleTasks,
  isSearching,
  isTaskDropTarget,
  isSectionDropTarget,
  onRenameSection,
  onRequestDeleteSection,
  onCreateTask,
  onToggleTaskComplete,
  onSelectTask,
  onDeleteTask,
}: SectionPanelProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(section.title);
  const [renameError, setRenameError] = useState<string | null>(null);

  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [quickAddError, setQuickAddError] = useState<string | null>(null);
  const [addingTask, setAddingTask] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const renameSettledRef = useRef(false);
  const quickAddInputRef = useRef<HTMLInputElement>(null);
  const taskNodeMapRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const prevTaskTopsRef = useRef<Map<number, number>>(new Map());
  const activeAnimationsRef = useRef<Map<number, Animation>>(new Map());

  const taskOrderKey = visibleTasks.map((t) => t.id).join(',');

  useLayoutEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const currentIds = taskOrderKey
      ? taskOrderKey.split(',').map(Number)
      : [];
    const nextTops = new Map<number, number>();
    const moves: Array<{ id: number; el: HTMLDivElement; deltaY: number }> = [];

    for (const id of currentIds) {
      const el = taskNodeMapRef.current.get(id);
      if (!el) continue;
      // offsetTop is immune to CSS transforms and page scroll
      const newTop = el.offsetTop;
      nextTops.set(id, newTop);

      const prevTop = prevTaskTopsRef.current.get(id);
      if (prevTop !== undefined && !prefersReducedMotion) {
        const deltaY = prevTop - newTop;
        if (Math.abs(deltaY) > 1) {
          moves.push({ id, el, deltaY });
        }
      }
    }

    prevTaskTopsRef.current = nextTops;

    if (moves.length === 0) return;

    for (const { id, el, deltaY } of moves) {
      activeAnimationsRef.current.get(id)?.cancel();

      if (typeof el.animate !== 'function') continue;

      const movingDown = deltaY < -20;
      if (movingDown) {
        el.style.position = 'relative';
        el.style.zIndex = '10';
      }

      const anim = el.animate(
        [
          { transform: `translateY(${deltaY}px)` },
          { transform: 'translateY(0)' },
        ],
        {
          duration: 340,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      );

      activeAnimationsRef.current.set(id, anim);

      const cleanup = () => {
        if (activeAnimationsRef.current.get(id) === anim) {
          activeAnimationsRef.current.delete(id);
        }
        if (movingDown) {
          el.style.position = '';
          el.style.zIndex = '';
        }
      };

      anim.onfinish = cleanup;
      anim.oncancel = cleanup;
    }
  }, [taskOrderKey]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `section-${section.id}`,
    data: {
      type: 'section',
      section,
    },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  useEffect(() => {
    setDraftTitle(section.title);
  }, [section.title]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  async function commitRename() {
    // Enter/Escape close the editor, which unmounts the focused input; the
    // trailing blur must not commit a second time (or commit after Escape).
    if (renameSettledRef.current) return;
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setRenameError('Section title cannot be empty.');
      return;
    }
    if (trimmed.length > 100) {
      setRenameError('Section title must be 100 characters or fewer.');
      return;
    }

    setRenameError(null);
    renameSettledRef.current = true;
    setIsEditingTitle(false);

    if (trimmed === section.title) {
      return;
    }

    await onRenameSection(section.id, trimmed);
  }

  function cancelRename() {
    renameSettledRef.current = true;
    setDraftTitle(section.title);
    setRenameError(null);
    setIsEditingTitle(false);
  }

  async function handleQuickAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (addingTask) return;

    const trimmed = quickAddTitle.trim();
    if (!trimmed) {
      setQuickAddError('Task title cannot be empty.');
      quickAddInputRef.current?.focus();
      return;
    }
    if (trimmed.length > 255) {
      setQuickAddError('Task title must be 255 characters or fewer.');
      quickAddInputRef.current?.focus();
      return;
    }

    setAddingTask(true);
    setQuickAddError(null);
    try {
      const ok = await onCreateTask(section.id, trimmed);
      if (ok) {
        setQuickAddTitle('');
      }
    } finally {
      setAddingTask(false);
      quickAddInputRef.current?.focus();
    }
  }

  return (
    <section
      ref={setNodeRef}
      style={style}
      id={`section-panel-${section.id}`}
      aria-label={`Section ${section.title}`}
      data-testid={`section-panel-${section.id}`}
      className={`flex w-full min-w-0 scroll-mt-28 flex-col rounded-[20px] border p-4 transition ${
        isDragging
          ? 'border-[#D6CFC5] bg-[#F5F1EA]/70 opacity-40'
          : isTaskDropTarget
            ? 'border-[#3D8B62] bg-[#F2F7F4] ring-2 ring-[#3D8B62]/20'
            : isSectionDropTarget
              ? 'border-[#8C837A] bg-[#FAF6EE] ring-2 ring-[#292524]/20'
              : 'border-[#E7E0D5] bg-[#FDFBF7] shadow-[0_4px_16px_rgba(56,43,31,0.04)]'
      }`}
    >
      {/* Section Header */}
      <div className="flex items-start justify-between gap-2 pb-3">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button
            type="button"
            aria-label={`Drag section ${section.title}`}
            title="Drag to reorder Section"
            {...attributes}
            {...listeners}
            className="flex h-9 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[#B8AFA4] transition hover:bg-[#F2ECE3] hover:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#292524]/20 active:cursor-grabbing sm:h-auto sm:w-auto sm:p-1"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <circle cx="5.5" cy="3.5" r="1.25" />
              <circle cx="10.5" cy="3.5" r="1.25" />
              <circle cx="5.5" cy="8" r="1.25" />
              <circle cx="10.5" cy="8" r="1.25" />
              <circle cx="5.5" cy="12.5" r="1.25" />
              <circle cx="10.5" cy="12.5" r="1.25" />
            </svg>
          </button>

          {isEditingTitle ? (
            <div className="min-w-0 flex-1">
              <input
                ref={titleInputRef}
                type="text"
                aria-label="Rename Section"
                value={draftTitle}
                maxLength={100}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  if (renameError) setRenameError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void commitRename();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    cancelRename();
                  }
                }}
                onBlur={() => {
                  void commitRename();
                }}
                className="w-full rounded-lg border border-[#8C837A] bg-white px-2.5 py-1 text-base font-semibold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#292524]/15 sm:py-0.5 sm:text-sm"
              />
              {renameError && (
                <p className="mt-1 text-xs text-[#DC5347]" role="alert">
                  {renameError}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                renameSettledRef.current = false;
                setDraftTitle(section.title);
                setRenameError(null);
                setIsEditingTitle(true);
              }}
              title="Click to rename Section"
              className="min-w-0 truncate rounded-lg px-1.5 py-0.5 text-left text-[15px] font-semibold text-[#292524] transition hover:bg-[#F2ECE3] focus:outline-none focus:ring-2 focus:ring-[#292524]/20"
            >
              {section.title}
            </button>
          )}

          <span
            aria-label={`${section.tasks.length} ${section.tasks.length === 1 ? 'Task' : 'Tasks'}`}
            className="shrink-0 rounded-full bg-[#F2ECE3] px-2.5 py-0.5 text-xs font-medium text-[#57534E]"
          >
            {isSearching
              ? `${visibleTasks.length}/${section.tasks.length}`
              : section.tasks.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onRequestDeleteSection(section)}
          aria-label={`Delete section ${section.title}`}
          title="Delete Section"
          className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full text-[#B8AFA4] transition hover:bg-[#DC5347]/10 hover:text-[#DC5347] focus:outline-none focus:ring-2 focus:ring-[#DC5347]/40 sm:h-auto sm:w-auto sm:p-1.5"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {/* Inline Quick-Add Task */}
      <form onSubmit={handleQuickAddSubmit} className="mb-3.5">
        <input
          ref={quickAddInputRef}
          type="text"
          value={quickAddTitle}
          readOnly={addingTask}
          aria-busy={addingTask}
          onChange={(e) => {
            setQuickAddTitle(e.target.value);
            if (quickAddError) setQuickAddError(null);
          }}
          placeholder="+ Add a Task..."
          aria-label={`Add a Task to ${section.title}`}
          maxLength={255}
          className="w-full rounded-xl border border-[#E7E0D5] bg-[#F7F3EC] px-3.5 py-2.5 text-base text-[#1C1917] placeholder:text-[#8C837A] transition focus:border-[#A89F94] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#292524]/10 read-only:opacity-60 sm:py-2 sm:text-sm"
        />
        {quickAddError && (
          <p className="mt-1.5 text-xs text-[#DC5347]" role="alert">
            {quickAddError}
          </p>
        )}
      </form>

      {/* Task List */}
      <div className="relative flex min-h-[120px] flex-1 flex-col gap-2.5">
        {visibleTasks.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-[14px] border border-dashed border-[#E2DACD] px-3 py-6 text-center text-xs text-[#8C837A]">
            {isSearching ? 'No matching Tasks' : 'No Tasks yet'}
          </div>
        ) : (
          visibleTasks.map((task) => (
            <div
              key={task.id}
              ref={(node) => {
                if (node) {
                  taskNodeMapRef.current.set(task.id, node);
                } else {
                  taskNodeMapRef.current.delete(task.id);
                }
              }}
            >
              <TaskItem
                task={task}
                onToggleComplete={onToggleTaskComplete}
                onSelect={onSelectTask}
                onDelete={onDeleteTask}
              />
            </div>
          ))
        )}
      </div>
    </section>
  );
}
