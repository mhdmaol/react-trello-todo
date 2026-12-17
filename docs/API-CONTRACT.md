# Shared REST API Contract

This document is the single source of truth for communication between the React frontend (`client/`) and the Express backend (`server/`). Both subagents must implement strictly against these endpoints, schemas, data types, and error formats while respecting [GLOSSARY.md](../GLOSSARY.md), [PRD.md](./PRD.md), [ADR 0001](./adr/0001-local-only-no-auth.md), and [ADR 0002](./adr/0002-raw-sql-mysql2-over-orm.md).

---

## 1. Conventions

- **Base URL**: `/api`
  - Local backend default: `http://localhost:3001`
  - Local frontend dev server (`http://localhost:5173`) proxies `/api/*` to `http://localhost:3001`.
- **Media Type**: `application/json; charset=utf-8` for all request and response bodies (except `204 No Content`).
- **Authentication**: None (local-only single-**Board** app per ADR 0001).
- **Field Casing**:
  - JSON payloads use `camelCase` (`sectionId`, `colorLabel`, `isCompleted`, `completedAt`, `createdAt`, `updatedAt`).
  - MySQL columns use `snake_case` (`section_id`, `color_label`, `is_completed`, `completed_at`, `created_at`, `updated_at`), mapped in the backend data layer.
- **Identifiers**: Positive integers (`number`). Non-numeric or non-positive path `:id` parameters return `400 VALIDATION_ERROR`.
- **Timestamps**: ISO-8601 UTC strings (e.g., `"2026-12-16T01:45:00.000Z"`).

---

## 2. Shared Data Types

### `ColorLabel`
Fixed 6-color palette (optional on a **Task**):
```ts
export type ColorLabel =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple';
```

### `Task`
```ts
export interface Task {
  id: number;
  sectionId: number;
  title: string;               // trimmed, 1..255 chars
  description: string | null;  // trimmed string or null
  colorLabel: ColorLabel | null;
  isCompleted: boolean;
  completedAt: string | null;  // ISO-8601 UTC when isCompleted === true, else null
  createdAt: string;           // ISO-8601 UTC
  updatedAt: string;           // ISO-8601 UTC
}
```

### `Section` & `SectionWithTasks`
```ts
export interface Section {
  id: number;
  title: string;      // trimmed, 1..100 chars
  position: number;   // 0-based integer horizontal order on the Board
  createdAt: string;  // ISO-8601 UTC
  updatedAt: string;  // ISO-8601 UTC
}

export interface SectionWithTasks extends Section {
  tasks: Task[];
}
```

### `BoardResponse`
```ts
export interface BoardResponse {
  sections: SectionWithTasks[];
}
```

### `ErrorResponse`
All `4xx` and `5xx` responses use this exact JSON shape:
```ts
export type ErrorCode = 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INTERNAL_ERROR';

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string>;
  };
}
```

---

## 3. Deterministic Sorting Rules

Both `GET /api/board` and frontend optimistic/local state updates must sort identically:

1. **Sections on the Board**: `position ASC`, tie-breaker `id ASC`.
2. **Tasks within each Section**:
   - **Active Tasks** (`isCompleted === false`) first, sorted by `createdAt DESC`, tie-breaker `id DESC`.
   - **Completed Tasks** (`isCompleted === true`) at the bottom, sorted by `completedAt DESC`, tie-breaker `id DESC`.

---

## 4. Endpoints

### Health

#### `GET /api/health`
Verifies the Express server is running.
- **Response `200 OK`**:
  ```json
  { "status": "ok" }
  ```

---

### Board

#### `GET /api/board`
Fetches all **Sections** and their **Tasks** on the **Board**.
- **Response `200 OK`**: `BoardResponse`
  ```json
  {
    "sections": [
      {
        "id": 1,
        "title": "Urgent",
        "position": 0,
        "createdAt": "2026-12-16T01:00:00.000Z",
        "updatedAt": "2026-12-16T01:00:00.000Z",
        "tasks": [
          {
            "id": 10,
            "sectionId": 1,
            "title": "Pay electricity bill",
            "description": "Before Friday evening",
            "colorLabel": "red",
            "isCompleted": false,
            "completedAt": null,
            "createdAt": "2026-12-16T01:05:00.000Z",
            "updatedAt": "2026-12-16T01:05:00.000Z"
          }
        ]
      }
    ]
  }
  ```
- **Empty Board**: Returns `200 OK` with `{ "sections": [] }`. Never auto-reseeds starter **Sections**.

---

### Sections

#### `POST /api/sections`
Creates a new **Section** appended to the right end of the **Board** (`position = MAX(position) + 1`, or `0` when the **Board** is empty).
- **Request body**:
  ```json
  { "title": "Errands" }
  ```
- **Validation**: `title` is required, must be a string, trimmed length `1..100`.
- **Response `201 Created`**:
  ```json
  {
    "section": {
      "id": 4,
      "title": "Errands",
      "position": 3,
      "createdAt": "2026-12-16T01:10:00.000Z",
      "updatedAt": "2026-12-16T01:10:00.000Z",
      "tasks": []
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`

#### `PATCH /api/sections/:id`
Renames an existing **Section**.
- **Request body**:
  ```json
  { "title": "Do Now" }
  ```
- **Validation**: `title` is required, trimmed length `1..100`.
- **Response `200 OK`**:
  ```json
  {
    "section": {
      "id": 1,
      "title": "Do Now",
      "position": 0,
      "createdAt": "2026-12-16T01:00:00.000Z",
      "updatedAt": "2026-12-16T01:12:00.000Z"
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`, `404 NOT_FOUND`

#### `PUT /api/sections/reorder`
Atomically updates the horizontal `position` (`0..N-1`) of all **Sections** on the **Board** inside a MySQL transaction.
- **Request body**:
  ```json
  { "sectionIds": [2, 1, 3] }
  ```
- **Validation**: `sectionIds` must be an array of positive integers containing every existing **Section** ID on the **Board** exactly once (no duplicates, no missing IDs, no unknown IDs).
- **Response `200 OK`**:
  ```json
  {
    "sections": [
      { "id": 2, "title": "Next Up", "position": 0, "createdAt": "...", "updatedAt": "..." },
      { "id": 1, "title": "Urgent", "position": 1, "createdAt": "...", "updatedAt": "..." },
      { "id": 3, "title": "Someday", "position": 2, "createdAt": "...", "updatedAt": "..." }
    ]
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`

#### `DELETE /api/sections/:id`
Hard-deletes a **Section** and cascade-deletes all **Tasks** inside it (`ON DELETE CASCADE`).
- **Response `204 No Content`**: Empty body.
- **Errors**: `400 VALIDATION_ERROR`, `404 NOT_FOUND`

---

### Tasks

#### `POST /api/tasks`
Creates a new active **Task** inside a **Section**.
- **Request body**:
  ```json
  {
    "sectionId": 1,
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "colorLabel": "green"
  }
  ```
  *(Only `sectionId` and `title` are required; `description` and `colorLabel` default to `null`.)*
- **Validation**:
  - `sectionId`: positive integer referencing an existing **Section** (`404 NOT_FOUND` if missing).
  - `title`: string, trimmed length `1..255`.
  - `description`: optional string or `null`; empty/whitespace-only strings normalize to `null`.
  - `colorLabel`: optional valid `ColorLabel` or `null`.
- **Response `201 Created`**:
  ```json
  {
    "task": {
      "id": 11,
      "sectionId": 1,
      "title": "Buy groceries",
      "description": "Milk, eggs, bread",
      "colorLabel": "green",
      "isCompleted": false,
      "completedAt": null,
      "createdAt": "2026-12-16T01:15:00.000Z",
      "updatedAt": "2026-12-16T01:15:00.000Z"
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`, `404 NOT_FOUND` (nonexistent `sectionId`)

#### `PATCH /api/tasks/:id`
Updates one or more fields on an existing **Task** (edit details, change/clear **Color Label**, toggle completion, or move to another **Section**).
- **Request body** (at least one field required):
  ```json
  {
    "title": "Buy groceries & coffee",
    "description": null,
    "colorLabel": "blue",
    "sectionId": 2,
    "isCompleted": true
  }
  ```
- **Validation & Behavioral Rules**:
  - Rejects empty patch body (`400 VALIDATION_ERROR`).
  - `title` (if provided): trimmed length `1..255`.
  - `description` (if provided): trimmed string or `null` (blank normalizes to `null`).
  - `colorLabel` (if provided): valid `ColorLabel` or `null`.
  - `sectionId` (if provided): must reference an existing **Section** (`404 NOT_FOUND` if missing). Changing `sectionId` does **not** alter `isCompleted` or `completedAt`.
  - `isCompleted` (if provided): boolean.
    - `false -> true`: sets `isCompleted = true` and `completedAt = NOW()`.
    - `true -> false`: sets `isCompleted = false` and `completedAt = null`.
    - Unchanged value: preserves existing `completedAt`.
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": 11,
      "sectionId": 2,
      "title": "Buy groceries & coffee",
      "description": null,
      "colorLabel": "blue",
      "isCompleted": true,
      "completedAt": "2026-12-16T01:20:00.000Z",
      "createdAt": "2026-12-16T01:15:00.000Z",
      "updatedAt": "2026-12-16T01:20:00.000Z"
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`, `404 NOT_FOUND` (nonexistent **Task** or target `sectionId`)

#### `DELETE /api/tasks/:id`
Hard-deletes a **Task**.
- **Response `204 No Content`**: Empty body.
- **Errors**: `400 VALIDATION_ERROR`, `404 NOT_FOUND`

---

## 5. Error Status Matrix

| HTTP Status | `error.code` | When Returned |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Malformed JSON, invalid `:id`, blank/oversized title, unknown `colorLabel`, empty `PATCH` payload, invalid `sectionIds` reorder list |
| `404` | `NOT_FOUND` | Unknown `:id` on **Section** or **Task**, or nonexistent `sectionId` on **Task** create/move |
| `500` | `INTERNAL_ERROR` | Unexpected database or server failure |
