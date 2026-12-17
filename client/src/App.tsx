import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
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

const SECTION_COLUMNS_STORAGE_KEY = 'personal-todo-section-columns';

function getColumnCount(width: number): number {
  if (width >= 1280) return 4;
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

function loadStoredSectionColumns(): Record<number, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SECTION_COLUMNS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k);
      if (Number.isInteger(id) && typeof v === 'number' && v >= 0) {
        result[id] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function saveStoredSectionColumns(map: Record<number, number>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SECTION_COLUMNS_STORAGE_KEY,
      JSON.stringify(map),
    );
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

function BoardColumn({
  columnIndex,
  isDropTarget,
  isDraggingSection,
  children,
}: {
  columnIndex: number;
  isDropTarget: boolean;
  isDraggingSection: boolean;
  children: ReactNode;
}) {
  const { setNodeRef } = useDroppable({
    id: `column-${columnIndex}`,
    data: { type: 'column', columnIndex },
  });

  return (
    <div
      ref={setNodeRef}
      data-testid={`board-column-${columnIndex}`}
      className={`flex min-w-0 flex-col gap-5 rounded-[22px] transition-colors ${
        isDraggingSection ? 'min-h-[260px] p-1.5 -m-1.5' : ''
      } ${
        isDropTarget
          ? 'bg-[#EAE3D9]/55 ring-2 ring-dashed ring-[#8C837A]/60'
          : isDraggingSection
            ? 'ring-1 ring-dashed ring-[#D6CFC5]/70'
            : ''
      }`}
    >
      {children}
    </div>
  );
}

/**
 * Put `task` into the Section named by its sectionId, removing any other copy
 * of it first. Used to roll back a single failed Task change without
 * discarding unrelated edits made while the request was in flight.
 */
function replaceTask(
  sections: SectionWithTasks[],
  task: Task,
): SectionWithTasks[] {
  return sections.map((s) => {
    const without = s.tasks.filter((t) => t.id !== task.id);
    if (s.id === task.sectionId) {
      return { ...s, tasks: sortTasks([...without, task]) };
    }
    return without.length === s.tasks.length ? s : { ...s, tasks: without };
  });
}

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
  const [overColumnIndex, setOverColumnIndex] = useState<number | null>(null);
  const [columnCount, setColumnCount] = useState<number>(() =>
    typeof window !== 'undefined' ? getColumnCount(window.innerWidth) : 3,
  );
  const [sectionColumns, setSectionColumns] = useState<Record<number, number>>(
    () => loadStoredSectionColumns(),
  );

  useEffect(() => {
    const onResize = () => setColumnCount(getColumnCount(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    saveStoredSectionColumns(sectionColumns);
  }, [sectionColumns]);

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

  const activeTaskCount = useMemo(
    () =>
      sections.reduce(
        (count, section) =>
          count + section.tasks.filter((task) => !task.isCompleted).length,
        0,
      ),
    [sections],
  );

  const visibleTasksBySectionId = useMemo(() => {
    const map = new Map<number, Task[]>();
    for (const section of sections) {
      map.set(section.id, filterTasksByQuery(section.tasks, searchQuery));
    }
    return map;
  }, [sections, searchQuery]);

  const columns = useMemo(() => {
    const cols: SectionWithTasks[][] = Array.from(
      { length: columnCount },
      () => [],
    );
    sections.forEach((section, index) => {
      const saved = sectionColumns[section.id];
      const targetCol =
        saved !== undefined
          ? Math.min(saved, columnCount - 1)
          : index % columnCount;
      cols[targetCol].push(section);
    });
    return cols;
  }, [sections, sectionColumns, columnCount]);

  const collisionDetection = useCallback<CollisionDetection>((args) => {
    const activeType = args.active.data.current?.type;
    if (activeType === 'task') {
      const sectionContainers = args.droppableContainers.filter(
        (c) => c.data.current?.type === 'section',
      );
      return closestCorners({ ...args, droppableContainers: sectionContainers });
    }
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0) {
      const sectionHit = pointerCollisions.find(
        (c) => c.data?.droppableContainer?.data?.current?.type === 'section',
      );
      return sectionHit ? [sectionHit] : pointerCollisions;
    }
    return closestCorners(args);
  }, []);

  async function handleCreateSection(title: string) {
    try {
      const created = await api.createSection(title);
      // Place new Section in the first empty column, or the least-populated (rightmost on tie)
      const counts = columns.map((c) => c.length);
      const emptyIdx = counts.findIndex((c) => c === 0);
      let targetCol = emptyIdx;
      if (targetCol === -1) {
        const minCount = Math.min(...counts);
        targetCol = counts.lastIndexOf(minCount);
      }
      setSectionColumns((prev) => ({ ...prev, [created.id]: targetCol }));
      setSections((prev) => sortSections([...prev, created]));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create Section.'));
    }
  }

  async function handleRenameSection(sectionId: number, title: string) {
    const previousTitle = sections.find((s) => s.id === sectionId)?.title;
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
      if (previousTitle !== undefined) {
        setSections((prev) =>
          prev.map((s) =>
            s.id === sectionId ? { ...s, title: previousTitle } : s,
          ),
        );
      }
      setError(getErrorMessage(err, 'Failed to rename Section.'));
    }
  }

  async function handleDeleteSection(sectionId: number) {
    const removed = sections.find((s) => s.id === sectionId);
    setSections((prev) => prev.filter((s) => s.id !== sectionId));
    try {
      await api.deleteSection(sectionId);
      setSectionColumns((prev) => {
        if (!(sectionId in prev)) return prev;
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
      setError(null);
    } catch (err) {
      if (removed) {
        setSections((prev) =>
          prev.some((s) => s.id === sectionId)
            ? prev
            : sortSections([...prev, removed]),
        );
      }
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

    setSections((prev) => replaceTask(prev, optimisticTask));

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
      setSections((prev) => replaceTask(prev, task));
      setError(getErrorMessage(err, 'Failed to update Task completion.'));
    }
  }

  async function handleSaveTask(
    taskId: number,
    updates: UpdateTaskInput,
  ): Promise<boolean> {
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
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save Task changes.'));
      return false;
    }
  }

  async function handleDeleteTask(taskId: number) {
    const removed = sections
      .flatMap((s) => s.tasks)
      .find((t) => t.id === taskId);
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
      if (removed) setSections((prev) => replaceTask(prev, removed));
      setError(getErrorMessage(err, 'Failed to delete Task.'));
    }
  }

  async function handleReorderSections(
    orderedIds: number[],
    nextColumnMap?: Record<number, number>,
  ) {
    const previousPositions = new Map(sections.map((s) => [s.id, s.position]));
    const previousColumns = sectionColumns;
    const nextPositions = new Map(orderedIds.map((id, index) => [id, index]));

    // Only positions change; Task edits made while this request is in
    // flight must survive both the optimistic update and a rollback.
    setSections((prev) =>
      sortSections(
        prev.map((s) => ({
          ...s,
          position: nextPositions.get(s.id) ?? s.position,
        })),
      ),
    );
    if (nextColumnMap) {
      setSectionColumns(nextColumnMap);
    }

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
      setSections((prev) =>
        sortSections(
          prev.map((s) => ({
            ...s,
            position: previousPositions.get(s.id) ?? s.position,
          })),
        ),
      );
      setSectionColumns(previousColumns);
      setError(getErrorMessage(err, 'Failed to reorder Sections.'));
    }
  }

  async function handleMoveTaskToSection(task: Task, targetSectionId: number) {
    if (task.sectionId === targetSectionId) return;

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
      setSections((prev) => replaceTask(prev, task));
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
      | { type: 'column'; columnIndex: number }
      | undefined;
    if (overData?.type === 'section') {
      setOverSectionId(overData.section.id);
      setOverColumnIndex(null);
    } else if (overData?.type === 'column') {
      setOverSectionId(null);
      setOverColumnIndex(overData.columnIndex);
    } else {
      setOverSectionId(null);
      setOverColumnIndex(null);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDrag(null);
    setOverSectionId(null);
    setOverColumnIndex(null);

    if (!over) return;

    const activeData = active.data.current as ActiveDrag | undefined;
    const overData = over.data.current as
      | { type: 'section'; section: SectionWithTasks }
      | { type: 'column'; columnIndex: number }
      | undefined;

    if (!activeData || !overData) return;

    if (activeData.type === 'section') {
      const activeSection = activeData.section;
      const sourceColIdx = columns.findIndex((col) =>
        col.some((s) => s.id === activeSection.id),
      );
      if (sourceColIdx === -1) return;

      // Snapshot every Section's current column so unaffected Sections stay put
      const nextColMap: Record<number, number> = { ...sectionColumns };
      columns.forEach((col, cIdx) => {
        col.forEach((s) => {
          nextColMap[s.id] = cIdx;
        });
      });

      const nextCols = columns.map((col) => [...col]);

      if (overData.type === 'column') {
        const targetColIdx = overData.columnIndex;
        if (
          targetColIdx === sourceColIdx &&
          nextCols[sourceColIdx][nextCols[sourceColIdx].length - 1]?.id ===
            activeSection.id
        ) {
          return;
        }
        nextCols[sourceColIdx] = nextCols[sourceColIdx].filter(
          (s) => s.id !== activeSection.id,
        );
        nextCols[targetColIdx].push(activeSection);
        nextColMap[activeSection.id] = targetColIdx;
      } else if (overData.type === 'section') {
        const overSection = overData.section;
        if (overSection.id === activeSection.id) return;

        const targetColIdx = columns.findIndex((col) =>
          col.some((s) => s.id === overSection.id),
        );
        if (targetColIdx === -1) return;

        if (sourceColIdx === targetColIdx) {
          const col = nextCols[sourceColIdx];
          const fromIdx = col.findIndex((s) => s.id === activeSection.id);
          const toIdx = col.findIndex((s) => s.id === overSection.id);
          if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
          nextCols[sourceColIdx] = arrayMove(col, fromIdx, toIdx);
        } else {
          // Move activeSection into targetColIdx without swapping overSection out
          const globalFrom = sections.findIndex(
            (s) => s.id === activeSection.id,
          );
          const globalTo = sections.findIndex((s) => s.id === overSection.id);
          nextCols[sourceColIdx] = nextCols[sourceColIdx].filter(
            (s) => s.id !== activeSection.id,
          );
          const overIdxInTarget = nextCols[targetColIdx].findIndex(
            (s) => s.id === overSection.id,
          );
          const insertIdx =
            globalFrom < globalTo ? overIdxInTarget + 1 : overIdxInTarget;
          nextCols[targetColIdx].splice(insertIdx, 0, activeSection);
          nextColMap[activeSection.id] = targetColIdx;
        }
      }

      const nextOrder = nextCols.flat().map((s) => s.id);
      void handleReorderSections(nextOrder, nextColMap);
    } else if (activeData.type === 'task' && overData.type === 'section') {
      const targetSectionId = overData.section.id;
      if (activeData.task.sectionId !== targetSectionId) {
        void handleMoveTaskToSection(activeData.task, targetSectionId);
      }
    }
  }

  function handleDragCancel() {
    setActiveDrag(null);
    setOverSectionId(null);
    setOverColumnIndex(null);
  }

  return (
    <div className="flex min-h-full flex-col bg-[#F5F1EA] text-[#1C1917]">
      <BoardHeader
        searchQuery={searchQuery}
        activeTaskCount={activeTaskCount}
        onSearchChange={setSearchQuery}
        onAddSectionClick={() => setIsAddSectionOpen(true)}
      />

      {error && (
        <div className="px-4 sm:px-6">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-7">
        {loading ? (
          <div
            className="flex flex-1 items-center justify-center text-sm text-[#78716C]"
            role="status"
          >
            Loading Board...
          </div>
        ) : sections.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-md rounded-[20px] border border-dashed border-[#CFC6B8] bg-[#FDFBF7] px-8 py-12 text-center shadow-[0_4px_16px_rgba(56,43,31,0.04)]">
              <h2 className="font-display text-2xl font-normal text-[#1C1917]">
                Your Board is empty
              </h2>
              <p className="mt-2 text-sm text-[#78716C]">
                Create your first Section to start organizing your Tasks.
              </p>
              <button
                type="button"
                onClick={() => setIsAddSectionOpen(true)}
                className="mt-6 rounded-full bg-[#292524] px-5 py-2.5 text-sm font-medium text-[#FAF8F5] shadow-[0_2px_6px_rgba(41,37,36,0.16)] transition hover:bg-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#292524] focus:ring-offset-2 focus:ring-offset-[#FDFBF7]"
              >
                + Add Section
              </button>
            </div>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
          >
            <SortableContext
              items={sections.map((s) => `section-${s.id}`)}
              strategy={() => null}
            >
              {sections.length > 1 && (
                <nav
                  aria-label="Jump to Section"
                  className="mb-3.5 flex flex-wrap gap-2 sm:hidden"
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
                      className="touch-manipulation rounded-full border border-[#E7E0D5] bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#44403C] shadow-[0_2px_6px_rgba(56,43,31,0.04)] active:bg-[#F2ECE3]"
                    >
                      {section.title}
                    </button>
                  ))}
                </nav>
              )}

              <div className="grid w-full grid-cols-1 items-start gap-5 pb-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {columns.map((colSections, colIndex) => (
                  <BoardColumn
                    key={colIndex}
                    columnIndex={colIndex}
                    isDraggingSection={activeDrag?.type === 'section'}
                    isDropTarget={
                      activeDrag?.type === 'section' &&
                      overColumnIndex === colIndex
                    }
                  >
                    {colSections.map((section) => (
                      <SectionPanel
                        key={section.id}
                        section={section}
                        visibleTasks={
                          visibleTasksBySectionId.get(section.id) ?? []
                        }
                        isSearching={isSearching}
                        isTaskDropTarget={
                          activeDrag?.type === 'task' &&
                          overSectionId === section.id &&
                          activeDrag.task.sectionId !== section.id
                        }
                        isSectionDropTarget={
                          activeDrag?.type === 'section' &&
                          overSectionId === section.id &&
                          activeDrag.section.id !== section.id
                        }
                        onRenameSection={handleRenameSection}
                        onRequestDeleteSection={handleRequestDeleteSection}
                        onCreateTask={handleCreateTask}
                        onToggleTaskComplete={handleToggleTaskComplete}
                        onSelectTask={setEditingTask}
                        onDeleteTask={handleDeleteTask}
                      />
                    ))}
                  </BoardColumn>
                ))}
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
