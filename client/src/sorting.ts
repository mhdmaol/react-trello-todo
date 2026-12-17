import type { SectionWithTasks, Task } from './types';

function toTimestamp(iso: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Deterministic Task sort matching docs/API-CONTRACT.md:
 * - Active Tasks (isCompleted === false) first, sorted by createdAt DESC, tie-breaker id DESC.
 * - Completed Tasks (isCompleted === true) at the bottom, sorted by completedAt DESC, tie-breaker id DESC.
 */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) {
      return a.isCompleted ? 1 : -1;
    }
    if (!a.isCompleted) {
      const createdDiff = toTimestamp(b.createdAt) - toTimestamp(a.createdAt);
      if (createdDiff !== 0) return createdDiff;
      return b.id - a.id;
    }
    const completedDiff =
      toTimestamp(b.completedAt) - toTimestamp(a.completedAt);
    if (completedDiff !== 0) return completedDiff;
    return b.id - a.id;
  });
}

/**
 * Deterministic Section sort matching docs/API-CONTRACT.md:
 * - position ASC, tie-breaker id ASC.
 * - Each Section's Tasks are sorted via sortTasks.
 */
export function sortSections(sections: SectionWithTasks[]): SectionWithTasks[] {
  return [...sections]
    .sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      return a.id - b.id;
    })
    .map((section) => ({
      ...section,
      tasks: sortTasks(section.tasks),
    }));
}

/**
 * Case-insensitive substring match against Task title and description.
 */
export function filterTasksByQuery(tasks: Task[], query: string): Task[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return tasks;

  return tasks.filter((task) => {
    const titleMatch = task.title.toLowerCase().includes(normalized);
    const descriptionMatch =
      task.description !== null &&
      task.description.toLowerCase().includes(normalized);
    return titleMatch || descriptionMatch;
  });
}
