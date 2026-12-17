import { useDraggable } from '@dnd-kit/core';
import { COLOR_LABEL_MAP, type Task } from '../types';

interface TaskItemProps {
  task: Task;
  onToggleComplete: (task: Task) => void;
  onSelect: (task: Task) => void;
  onDelete: (taskId: number) => void;
}

export function TaskItemContent({
  task,
  onToggleComplete,
  onSelect,
  onDelete,
  isOverlay = false,
}: {
  task: Task;
  onToggleComplete?: (task: Task) => void;
  onSelect?: (task: Task) => void;
  onDelete?: (taskId: number) => void;
  isOverlay?: boolean;
}) {
  const colorOption = task.colorLabel ? COLOR_LABEL_MAP[task.colorLabel] : null;
  const hasDescription =
    task.description !== null && task.description.trim().length > 0;

  return (
    <div
      data-testid={`task-item-${task.id}`}
      data-color-label={task.colorLabel ?? ''}
      onClick={() => onSelect?.(task)}
      className={`group relative flex cursor-pointer touch-manipulation items-start gap-2.5 overflow-hidden rounded-lg border p-3.5 transition sm:p-3 ${
        isOverlay
          ? 'border-blue-300 bg-white shadow-lg ring-2 ring-blue-500/20'
          : task.isCompleted
            ? 'border-slate-200/80 bg-slate-50/80 text-slate-400 hover:border-slate-300'
            : 'border-slate-200 bg-white text-slate-900 shadow-2xs hover:border-slate-300 hover:shadow-xs'
      }`}
    >
      {colorOption && (
        <span
          aria-label={`Color Label: ${colorOption.label}`}
          className={`absolute inset-y-0 left-0 w-1.5 ${colorOption.barClass}`}
        />
      )}

      <div
        className={`-m-1.5 flex items-center p-1.5 pt-1.5 sm:m-0 sm:p-0 sm:pt-0.5 ${colorOption ? 'pl-3 sm:pl-1.5' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <label className="group/check relative flex h-6 w-6 cursor-pointer items-center justify-center sm:h-5 sm:w-5">
          <input
            type="checkbox"
            checked={task.isCompleted}
            onChange={() => onToggleComplete?.(task)}
            aria-label={`Mark "${task.title}" as ${task.isCompleted ? 'incomplete' : 'complete'}`}
            className="peer sr-only"
          />
          {task.isCompleted && (
            <span
              aria-hidden="true"
              className="animate-check-ring pointer-events-none absolute inset-0 rounded-full bg-emerald-400/50"
            />
          )}
          <span
            aria-hidden="true"
            className={`relative flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all duration-200 ease-out peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 group-active/check:scale-90 ${
              task.isCompleted
                ? 'animate-check-pop border-emerald-500 bg-emerald-500 text-white shadow-xs shadow-emerald-500/30'
                : 'border-slate-300 bg-white text-transparent group-hover/check:border-emerald-400 group-hover/check:bg-emerald-50/60'
            }`}
          >
            <svg
              className="h-3 w-3"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M2.75 7.25L5.75 10.25L11.25 3.75"
                style={{
                  strokeDasharray: 16,
                  strokeDashoffset: task.isCompleted ? 0 : 16,
                  transition: 'stroke-dashoffset 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </svg>
          </span>
        </label>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`break-words text-sm leading-snug font-medium transition-colors duration-200 ${
            task.isCompleted ? 'text-slate-400 line-through' : 'text-slate-800'
          }`}
        >
          {task.title}
        </p>

        {hasDescription && (
          <div
            className="mt-1.5 flex items-center gap-1 text-xs text-slate-400"
            title="Has description"
            aria-label="Has description"
          >
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 5A.75.75 0 012.75 9h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 9.75zm0 5A.75.75 0 012.75 14h9.5a.75.75 0 010 1.5h-9.5a.75.75 0 01-.75-.75z"
                clipRule="evenodd"
              />
            </svg>
            <span className="truncate">{task.description}</span>
          </div>
        )}
      </div>

      {!isOverlay && onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(task.id);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Delete task "${task.title}"`}
          title="Delete Task"
          className="-mt-1 -mr-1 flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 sm:h-7 sm:w-7 sm:text-slate-300 sm:group-hover:text-slate-400"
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
      )}
    </div>
  );
}

export function TaskItem({
  task,
  onToggleComplete,
  onSelect,
  onDelete,
}: TaskItemProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `task-${task.id}`,
    data: {
      type: 'task',
      task,
    },
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={isDragging ? 'opacity-40' : undefined}
    >
      <TaskItemContent
        task={task}
        onToggleComplete={onToggleComplete}
        onSelect={onSelect}
        onDelete={onDelete}
      />
    </div>
  );
}
