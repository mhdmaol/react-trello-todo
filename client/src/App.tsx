import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { ApiError, api } from './api';
import { AddSectionModal } from './components/AddSectionModal';
import { BoardHeader } from './components/BoardHeader';
import { DeleteSectionModal } from './components/DeleteSectionModal';
import { ErrorBanner } from './components/ErrorBanner';
import {
  SectionPanel,
  SectionPanelOverlay,
} from './components/SectionPanel';
import { TaskEditModal } from './components/TaskEditModal';
import { TaskItemContent } from './components/TaskItem';
import { filterTasksByQuery, sortSections, sortTasks } from './sorting';
import type { SectionWithTasks, Task, UpdateTaskInput } from './types';

type ActiveDrag =
  | { type: 'section'; section: SectionWithTasks }
  | { type: 'task'; task: Task };

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function App() {
  const [sections, setSections] = useState<SectionWithTasks[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [deletingSection, setDeletingSection] =
    useState<SectionWithTasks | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [overSectionId, setOverSectionId] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getBoard();
      setSections(sortSections(data.sections));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load the Board.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const isSearching = searchQuery.trim().length > 0;

  const visibleTasksBySectionId = useMemo(() => {
    const map = new Map<number, Task[]>();
    for (const section of sections) {
      map.set(section.id, filterTasksByQuery(section.tasks, searchQuery));
    }
    return map;
  }, [sections, searchQuery]);

  async function handleCreateSection(title: string) {
    try {
      const created = await api.createSection(title);
      setSections((prev) => sortSections([...prev, created]));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create Section.'));
    }
  }

  async function handleRenameSection(sectionId: number, title: string) {
    const previous = sections;
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, title } : s)),
    );
    try {
      const updated = await api.renameSection(sectionId, title);
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? { ...s, title: updated.title, updatedAt: updated.updatedAt }
            : s,
        ),
      );
      setError(null);
    } catch (err) {
      setSections(previous);
      setError(getErrorMessage(err, 'Failed to rename Section.'));
    }
  }

  async function handleDeleteSection(sectionId: number) {
    const previous = sections;
    setSections((prev) => prev.filter((s) => s.id !== sectionId));
    try {
      await api.deleteSection(sectionId);
      setError(null);
    } catch (err) {
      setSections(previous);
      setError(getErrorMessage(err, 'Failed to delete Section.'));
    }
  }

  function handleRequestDeleteSection(section: SectionWithTasks) {
    if (section.tasks.length === 0) {
      void handleDeleteSection(section.id);
    } else {
      setDeletingSection(section);
    }
  }

  async function handleCreateTask(
    sectionId: number,
    title: string,
  ): Promise<boolean> {
    try {
      const created = await api.createTask({ sectionId, title });
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? { ...s, tasks: sortTasks([...s.tasks, created]) }
            : s,
        ),
      );
      setError(null);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create Task.'));
      return false;
    }
  }

  async function handleToggleTaskComplete(task: Task) {
    const nextCompleted = !task.isCompleted;
    const optimisticTask: Task = {
      ...task,
      isCompleted: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : null,
    };

    const previous = sections;
    setSections((prev) =>
      prev.map((s) =>
        s.id === task.sectionId
          ? {
              ...s,
              tasks: sortTasks(
                s.tasks.map((t) => (t.id === task.id ? optimisticTask : t)),
              ),
            }
          : s,
      ),
    );

    try {
      const updated = await api.updateTask(task.id, {
        isCompleted: nextCompleted,
      });
      setSections((prev) =>
        prev.map((s) =>
          s.id === updated.sectionId
            ? {
                ...s,
                tasks: sortTasks(
                  s.tasks.map((t) => (t.id === updated.id ? updated : t)),
                ),
              }
            : s,
        ),
      );
      setError(null);
    } catch (err) {
      setSections(previous);
      setError(getErrorMessage(err, 'Failed to update Task completion.'));
    }
  }

  async function handleSaveTask(taskId: number, updates: UpdateTaskInput) {
    try {
      const updated = await api.updateTask(taskId, updates);
      setSections((prev) =>
        prev.map((s) =>
          s.id === updated.sectionId
            ? {
                ...s,
                tasks: sortTasks(
                  s.tasks.map((t) => (t.id === updated.id ? updated : t)),
                ),
              }
            : s,
        ),
      );
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save Task changes.'));
    }
  }

  async function handleDeleteTask(taskId: number) {
    const previous = sections;
    setSections((prev) =>
      prev.map((s) => ({
        ...s,
        tasks: s.tasks.filter((t) => t.id !== taskId),
      })),
    );
    try {
      await api.deleteTask(taskId);
      setError(null);
    } catch (err) {
      setSections(previous);
      setError(getErrorMessage(err, 'Failed to delete Task.'));
    }
  }

  async function handleReorderSections(orderedIds: number[]) {
    const previous = sections;
    const byId = new Map(sections.map((s) => [s.id, s]));
    const reordered = orderedIds
      .map((id, index) => {
        const s = byId.get(id);
        return s ? { ...s, position: index } : null;
      })
      .filter((s): s is SectionWithTasks => s !== null);

    setSections(reordered);

    try {
      const updatedSections = await api.reorderSections(orderedIds);
      const posById = new Map(updatedSections.map((s) => [s.id, s]));
      setSections((prev) =>
        sortSections(
          prev.map((s) => {
            const serverSection = posById.get(s.id);
            return serverSection
              ? {
                  ...s,
                  position: serverSection.position,
                  updatedAt: serverSection.updatedAt,
                }
              : s;
          }),
        ),
      );
      setError(null);
    } catch (err) {
      setSections(previous);
      setError(getErrorMessage(err, 'Failed to reorder Sections.'));
    }
  }

  async function handleMoveTaskToSection(task: Task, targetSectionId: number) {
    if (task.sectionId === targetSectionId) return;

    const previous = sections;
    const movedOptimistic: Task = {
      ...task,
      sectionId: targetSectionId,
    };

    setSections((prev) =>
      prev.map((s) => {
        if (s.id === task.sectionId) {
          return { ...s, tasks: s.tasks.filter((t) => t.id !== task.id) };
        }
        if (s.id === targetSectionId) {
          return { ...s, tasks: sortTasks([...s.tasks, movedOptimistic]) };
        }
        return s;
      }),
    );

    try {
      const updated = await api.updateTask(task.id, {
        sectionId: targetSectionId,
      });
      setSections((prev) =>
        prev.map((s) => {
          if (s.id === updated.sectionId) {
            return {
              ...s,
              tasks: sortTasks(
                s.tasks.map((t) => (t.id === updated.id ? updated : t)),
              ),
            };
          }
          return s;
        }),
      );
      setError(null);
    } catch (err) {
      setSections(previous);
      setError(getErrorMessage(err, 'Failed to move Task.'));
    }
  }

  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current as ActiveDrag | undefined;
    if (data?.type === 'section') {
      setActiveDrag({ type: 'section', section: data.section });
    } else if (data?.type === 'task') {
      setActiveDrag({ type: 'task', task: data.task });
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const overData = event.over?.data.current as
      | { type: 'section'; section: SectionWithTasks }
      | undefined;
    if (overData?.type === 'section') {
      setOverSectionId(overData.section.id);
    } else {
      setOverSectionId(null);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDrag(null);
    setOverSectionId(null);

    if (!over) return;

    const activeData = active.data.current as ActiveDrag | undefined;
    const overData = over.data.current as
      | { type: 'section'; section: SectionWithTasks }
      | undefined;

    if (!activeData || !overData || overData.type !== 'section') return;

    if (activeData.type === 'section') {
      const fromIndex = sections.findIndex(
        (s) => s.id === activeData.section.id,
      );
      const toIndex = sections.findIndex((s) => s.id === overData.section.id);
      if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
        const nextOrder = arrayMove(sections, fromIndex, toIndex).map(
          (s) => s.id,
        );
        void handleReorderSections(nextOrder);
      }
    } else if (activeData.type === 'task') {
      const targetSectionId = overData.section.id;
      if (activeData.task.sectionId !== targetSectionId) {
        void handleMoveTaskToSection(activeData.task, targetSectionId);
      }
    }
  }

  function handleDragCancel() {
    setActiveDrag(null);
    setOverSectionId(null);
  }

  return (
    <div className="flex min-h-full flex-col bg-slate-100 text-slate-900">
      <BoardHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAddSectionClick={() => setIsAddSectionOpen(true)}
      />

      {error && (
        <div className="px-4 sm:px-6">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col px-3 py-4 sm:px-6 sm:py-6">
        {loading ? (
          <div
            className="flex flex-1 items-center justify-center text-sm text-slate-500"
            role="status"
          >
            Loading Board...
          </div>
        ) : sections.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-md rounded-2xl border border-dashed border-slate-300 bg-white px-8 py-12 text-center shadow-2xs">
              <h2 className="text-lg font-semibold text-slate-900">
                Your Board is empty
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Create your first Section to start organizing your Tasks.
              </p>
              <button
                type="button"
                onClick={() => setIsAddSectionOpen(true)}
                className="mt-6 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-2xs transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
              >
                + Add Section
              </button>
            </div>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
          >
            <SortableContext
              items={sections.map((s) => `section-${s.id}`)}
              strategy={rectSortingStrategy}
            >
              {sections.length > 1 && (
                <nav
                  aria-label="Jump to Section"
                  className="mb-3 flex flex-wrap gap-2 sm:hidden"
                >
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        document
                          .getElementById(`section-panel-${section.id}`)
                          ?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                      }}
                      className="touch-manipulation rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs active:bg-slate-100"
                    >
                      {section.title}
                    </button>
                  ))}
                </nav>
              )}

              <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,19.5rem),1fr))] items-start gap-4 pb-6">
                {sections.map((section) => (
                  <SectionPanel
                    key={section.id}
                    section={section}
                    visibleTasks={visibleTasksBySectionId.get(section.id) ?? []}
                    isSearching={isSearching}
                    isTaskDropTarget={
                      activeDrag?.type === 'task' &&
                      overSectionId === section.id &&
                      activeDrag.task.sectionId !== section.id
                    }
                    onRenameSection={handleRenameSection}
                    onRequestDeleteSection={handleRequestDeleteSection}
                    onCreateTask={handleCreateTask}
                    onToggleTaskComplete={handleToggleTaskComplete}
                    onSelectTask={setEditingTask}
                    onDeleteTask={handleDeleteTask}
                  />
                ))}

                <button
                  type="button"
                  onClick={() => setIsAddSectionOpen(true)}
                  className="hidden min-h-[56px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300/90 bg-slate-50/70 px-4 py-4 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:bg-white hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 sm:flex"
                >
                  + Add Section
                </button>
              </div>
            </SortableContext>

            <DragOverlay>
              {activeDrag?.type === 'section' ? (
                <SectionPanelOverlay
                  section={activeDrag.section}
                  visibleTasks={
                    visibleTasksBySectionId.get(activeDrag.section.id) ?? []
                  }
                />
              ) : activeDrag?.type === 'task' ? (
                <TaskItemContent task={activeDrag.task} isOverlay />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </main>

      {isAddSectionOpen && (
        <AddSectionModal
          onClose={() => setIsAddSectionOpen(false)}
          onCreate={handleCreateSection}
        />
      )}

      {deletingSection && (
        <DeleteSectionModal
          section={deletingSection}
          onClose={() => setDeletingSection(null)}
          onConfirm={handleDeleteSection}
        />
      )}

      {editingTask && (
        <TaskEditModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={handleSaveTask}
        />
      )}
    </div>
  );
}
