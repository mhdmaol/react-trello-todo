import { vi } from 'vitest';
import { sortSections } from '../sorting';
import type { ColorLabel, ErrorResponse, SectionWithTasks, Task } from '../types';

export interface RecordedRequest {
  method: string;
  url: string;
  body: unknown;
}

export interface FakeServerOptions {
  initialSections?: SectionWithTasks[];
  failNext?: {
    method?: string;
    pathIncludes?: string;
    status?: number;
    error?: ErrorResponse;
    networkError?: boolean;
  };
}

export function createSampleBoard(): SectionWithTasks[] {
  return [
    {
      id: 1,
      title: 'Urgent',
      position: 0,
      createdAt: '2026-12-16T01:00:00.000Z',
      updatedAt: '2026-12-16T01:00:00.000Z',
      tasks: [
        {
          id: 10,
          sectionId: 1,
          title: 'Pay electricity bill',
          description: 'Before Friday evening via banking portal',
          colorLabel: 'red',
          isCompleted: false,
          completedAt: null,
          createdAt: '2026-12-16T01:05:00.000Z',
          updatedAt: '2026-12-16T01:05:00.000Z',
        },
        {
          id: 11,
          sectionId: 1,
          title: 'Call dentist',
          description: null,
          colorLabel: null,
          isCompleted: false,
          completedAt: null,
          createdAt: '2026-12-16T01:02:00.000Z',
          updatedAt: '2026-12-16T01:02:00.000Z',
        },
        {
          id: 12,
          sectionId: 1,
          title: 'Submit tax form',
          description: 'Receipt saved in folder',
          colorLabel: 'green',
          isCompleted: true,
          completedAt: '2026-12-16T01:06:00.000Z',
          createdAt: '2026-12-16T01:01:00.000Z',
          updatedAt: '2026-12-16T01:06:00.000Z',
        },
      ],
    },
    {
      id: 2,
      title: 'Next Up',
      position: 1,
      createdAt: '2026-12-16T01:00:01.000Z',
      updatedAt: '2026-12-16T01:00:01.000Z',
      tasks: [
        {
          id: 20,
          sectionId: 2,
          title: 'Buy groceries',
          description: 'Milk, eggs, sourdough bread',
          colorLabel: 'blue',
          isCompleted: false,
          completedAt: null,
          createdAt: '2026-12-16T01:04:00.000Z',
          updatedAt: '2026-12-16T01:04:00.000Z',
        },
      ],
    },
    {
      id: 3,
      title: 'Someday',
      position: 2,
      createdAt: '2026-12-16T01:00:02.000Z',
      updatedAt: '2026-12-16T01:00:02.000Z',
      tasks: [],
    },
  ];
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export function installFetchStub(options: FakeServerOptions = {}) {
  let sections: SectionWithTasks[] = structuredClone(
    options.initialSections ?? createSampleBoard(),
  );
  let nextSectionId =
    sections.reduce((max, s) => Math.max(max, s.id), 0) + 1;
  let nextTaskId =
    sections
      .flatMap((s) => s.tasks)
      .reduce((max, t) => Math.max(max, t.id), 0) + 1;
  let timestampCounter = 1;
  const requests: RecordedRequest[] = [];
  let failNext = options.failNext;

  const nextIso = () => {
    const seconds = String(timestampCounter++).padStart(2, '0');
    return `2026-12-16T02:00:${seconds}.000Z`;
  };

  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method ?? 'GET').toUpperCase();
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;

      requests.push({ method, url, body });

      if (
        failNext &&
        (!failNext.method || failNext.method === method) &&
        (!failNext.pathIncludes || url.includes(failNext.pathIncludes))
      ) {
        const currentFail = failNext;
        failNext = undefined;
        if (currentFail.networkError) {
          throw new TypeError('Failed to fetch');
        }
        return jsonResponse(
          currentFail.error ?? {
            error: {
              code: 'INTERNAL_ERROR',
              message: 'Database connection failed',
            },
          },
          currentFail.status ?? 500,
        );
      }

      // GET /api/board
      if (method === 'GET' && url === '/api/board') {
        return jsonResponse({ sections: sortSections(sections) }, 200);
      }

      // POST /api/sections
      if (method === 'POST' && url === '/api/sections') {
        const title = String(body?.title ?? '').trim();
        if (!title) {
          return jsonResponse(
            {
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Section title is required',
              },
            },
            400,
          );
        }
        const maxPos = sections.reduce(
          (max, s) => Math.max(max, s.position),
          -1,
        );
        const now = nextIso();
        const created: SectionWithTasks = {
          id: nextSectionId++,
          title,
          position: maxPos + 1,
          createdAt: now,
          updatedAt: now,
          tasks: [],
        };
        sections.push(created);
        return jsonResponse({ section: created }, 201);
      }

      // PUT /api/sections/reorder
      if (method === 'PUT' && url === '/api/sections/reorder') {
        const sectionIds = body?.sectionIds as number[];
        const byId = new Map(sections.map((s) => [s.id, s]));
        const now = nextIso();
        sections = sectionIds.map((id, idx) => {
          const existing = byId.get(id)!;
          return {
            ...existing,
            position: idx,
            updatedAt: now,
          };
        });
        return jsonResponse(
          {
            sections: sections.map(({ tasks: _tasks, ...rest }) => rest),
          },
          200,
        );
      }

      // PATCH /api/sections/:id
      const patchSectionMatch = url.match(/^\/api\/sections\/(\d+)$/);
      if (method === 'PATCH' && patchSectionMatch) {
        const id = Number(patchSectionMatch[1]);
        const target = sections.find((s) => s.id === id);
        if (!target) {
          return jsonResponse(
            { error: { code: 'NOT_FOUND', message: 'Section not found' } },
            404,
          );
        }
        target.title = String(body?.title ?? '').trim();
        target.updatedAt = nextIso();
        const { tasks: _tasks, ...sectionOnly } = target;
        return jsonResponse({ section: sectionOnly }, 200);
      }

      // DELETE /api/sections/:id
      if (method === 'DELETE' && patchSectionMatch) {
        const id = Number(patchSectionMatch[1]);
        sections = sections.filter((s) => s.id !== id);
        return new Response(null, { status: 204 });
      }

      // POST /api/tasks
      if (method === 'POST' && url === '/api/tasks') {
        const sectionId = Number(body?.sectionId);
        const target = sections.find((s) => s.id === sectionId);
        if (!target) {
          return jsonResponse(
            { error: { code: 'NOT_FOUND', message: 'Section not found' } },
            404,
          );
        }
        const now = nextIso();
        const created: Task = {
          id: nextTaskId++,
          sectionId,
          title: String(body?.title ?? '').trim(),
          description: body?.description ? String(body.description).trim() : null,
          colorLabel: (body?.colorLabel as ColorLabel | null) ?? null,
          isCompleted: false,
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        target.tasks.push(created);
        return jsonResponse({ task: created }, 201);
      }

      // PATCH /api/tasks/:id
      const taskMatch = url.match(/^\/api\/tasks\/(\d+)$/);
      if (method === 'PATCH' && taskMatch) {
        const id = Number(taskMatch[1]);
        let foundTask: Task | undefined;
        let sourceSection: SectionWithTasks | undefined;
        for (const s of sections) {
          const t = s.tasks.find((item) => item.id === id);
          if (t) {
            foundTask = t;
            sourceSection = s;
            break;
          }
        }
        if (!foundTask || !sourceSection) {
          return jsonResponse(
            { error: { code: 'NOT_FOUND', message: 'Task not found' } },
            404,
          );
        }

        const now = nextIso();
        if (body?.title !== undefined) {
          foundTask.title = String(body.title).trim();
        }
        if (body?.description !== undefined) {
          foundTask.description =
            body.description === null || String(body.description).trim() === ''
              ? null
              : String(body.description).trim();
        }
        if (body?.colorLabel !== undefined) {
          foundTask.colorLabel = body.colorLabel as ColorLabel | null;
        }
        if (body?.isCompleted !== undefined) {
          const nextCompleted = Boolean(body.isCompleted);
          if (nextCompleted !== foundTask.isCompleted) {
            foundTask.isCompleted = nextCompleted;
            foundTask.completedAt = nextCompleted ? now : null;
          }
        }
        if (
          body?.sectionId !== undefined &&
          Number(body.sectionId) !== sourceSection.id
        ) {
          const targetSection = sections.find(
            (s) => s.id === Number(body.sectionId),
          );
          if (!targetSection) {
            return jsonResponse(
              { error: { code: 'NOT_FOUND', message: 'Section not found' } },
              404,
            );
          }
          sourceSection.tasks = sourceSection.tasks.filter((t) => t.id !== id);
          foundTask.sectionId = targetSection.id;
          targetSection.tasks.push(foundTask);
        }
        foundTask.updatedAt = now;
        return jsonResponse({ task: { ...foundTask } }, 200);
      }

      // DELETE /api/tasks/:id
      if (method === 'DELETE' && taskMatch) {
        const id = Number(taskMatch[1]);
        for (const s of sections) {
          s.tasks = s.tasks.filter((t) => t.id !== id);
        }
        return new Response(null, { status: 204 });
      }

      return jsonResponse(
        { error: { code: 'NOT_FOUND', message: `Unhandled ${method} ${url}` } },
        404,
      );
    },
  );

  vi.stubGlobal('fetch', fetchMock);

  return {
    fetchMock,
    requests,
    setFailNext(next: FakeServerOptions['failNext']) {
      failNext = next;
    },
  };
}
