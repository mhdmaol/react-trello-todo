import type {
  BoardResponse,
  CreateTaskInput,
  ErrorCode,
  ErrorResponse,
  Section,
  SectionWithTasks,
  Task,
  UpdateTaskInput,
} from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode | 'NETWORK_ERROR';
  readonly details?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code: ErrorCode | 'NETWORK_ERROR',
    details?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false;
  }
  const err = (value as { error: unknown }).error;
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  );
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        ...(init?.body !== undefined
          ? { 'Content-Type': 'application/json; charset=utf-8' }
          : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check that the backend is running.',
      0,
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      // Non-JSON error body
    }

    if (isErrorResponse(parsed)) {
      throw new ApiError(
        parsed.error.message,
        response.status,
        parsed.error.code,
        parsed.error.details,
      );
    }

    throw new ApiError(
      `Request failed with status ${response.status}.`,
      response.status,
      'INTERNAL_ERROR',
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  getHealth(): Promise<{ status: string }> {
    return request<{ status: string }>('/api/health');
  },

  getBoard(): Promise<BoardResponse> {
    return request<BoardResponse>('/api/board');
  },

  async createSection(title: string): Promise<SectionWithTasks> {
    const data = await request<{ section: SectionWithTasks }>('/api/sections', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    return data.section;
  },

  async renameSection(id: number, title: string): Promise<Section> {
    const data = await request<{ section: Section }>(`/api/sections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
    return data.section;
  },

  async reorderSections(sectionIds: number[]): Promise<Section[]> {
    const data = await request<{ sections: Section[] }>('/api/sections/reorder', {
      method: 'PUT',
      body: JSON.stringify({ sectionIds }),
    });
    return data.sections;
  },

  deleteSection(id: number): Promise<void> {
    return request<void>(`/api/sections/${id}`, {
      method: 'DELETE',
    });
  },

  async createTask(input: CreateTaskInput): Promise<Task> {
    const data = await request<{ task: Task }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return data.task;
  },

  async updateTask(id: number, input: UpdateTaskInput): Promise<Task> {
    const data = await request<{ task: Task }>(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return data.task;
  },

  deleteTask(id: number): Promise<void> {
    return request<void>(`/api/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};
