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
      className={`group relative flex cursor-pointer touch-manipulation items-start gap-2.5 overflow-hidden rounded-[14px] border p-3.5 transition-all duration-200 sm:p-3.5 ${
        isOverlay
          ? 'border-[#C9C0B5] bg-white shadow-[0_12px_28px_rgba(56,43,31,0.14)] ring-2 ring-[#292524]/10'
          : task.isCompleted
            ? 'border-[#ECE6DC] bg-[#F7F4EE] text-[#A8A29E] hover:border-[#DFD7CB]'
            : 'border-[#E7E1D7] bg-white text-[#1C1917] shadow-[0_2px_6px_rgba(56,43,31,0.05)] hover:border-[#D6CFC5] hover:shadow-[0_4px_12px_rgba(56,43,31,0.07)]'
      }`}
    >
      {colorOption && (
        <span
          aria-label={`Color Label: ${colorOption.label}`}
          className={`absolute inset-y-2.5 left-1.5 w-[3.5px] rounded-full transition-opacity duration-200 ${colorOption.barClass} ${
            task.isCompleted ? 'opacity-35' : 'opacity-100'
          }`}
        />
      )}

      <div
        className={`-m-1.5 flex items-center p-1.5 pt-1.5 sm:m-0 sm:p-0 sm:pt-0.5 ${colorOption ? 'pl-3.5 sm:pl-2' : ''}`}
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
              className="animate-check-ring pointer-events-none absolute inset-0 rounded-full bg-[#3D8B62]/40"
            />
          )}
          <span
            aria-hidden="true"
            className={`relative flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all duration-200 ease-out peer-focus-visible:ring-2 peer-focus-visible:ring-[#292524] peer-focus-visible:ring-offset-2 group-active/check:scale-90 ${
              task.isCompleted
                ? 'animate-check-pop border-[#3D8B62] bg-[#3D8B62] text-white shadow-xs shadow-[#3D8B62]/30'
                : 'border-[#C9C0B5] bg-[#FAF8F4] text-transparent group-hover/check:border-[#3D8B62] group-hover/check:bg-[#3D8B62]/10'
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
                  transition:
                    'stroke-dashoffset 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </svg>
          </span>
        </label>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`break-words text-sm leading-snug font-medium transition-colors duration-200 ${
            task.isCompleted ? 'text-[#A8A29E] line-through' : 'text-[#1C1917]'
          }`}
        >
          {task.title}
        </p>

        {hasDescription && (
          <p
            className={`mt-1 line-clamp-1 text-xs leading-relaxed ${
              task.isCompleted ? 'text-[#A8A29E]/80' : 'text-[#78716C]'
            }`}
            title={task.description ?? undefined}
            aria-label="Has description"
          >
            {task.description}
          </p>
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
          className="-mt-1 -mr-1 flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-full text-[#B8AFA4] transition hover:bg-[#DC5347]/10 hover:text-[#DC5347] focus:outline-none focus:ring-2 focus:ring-[#DC5347]/40 sm:h-7 sm:w-7 sm:text-[#D6CFC5] sm:group-hover:text-[#B8AFA4]"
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
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    isDragging,
  } = useDraggable({
    id: `task-${task.id}`,
    data: {
      type: 'task',
      task,
    },
  });

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        // Registering the wrapper as the activator makes the KeyboardSensor
        // ignore Space/Enter coming from the nested checkbox and delete button,
        // which would otherwise start a drag and swallow their own action.
        setActivatorNodeRef(node);
      }}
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
