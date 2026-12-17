# Personal Todo Board — Product Requirements Document

## Problem Statement

Managing everyday personal to-dos in heavyweight project management tools introduces unnecessary friction: sign-in walls, multi-workspace navigation, cluttered fields, and complex configuration get in the way of simply capturing what needs to be done and seeing what is urgent at a glance. The user wants a lightweight, local-only personal to-do board inspired by Trello that opens directly to their work, lets them organize **Tasks** across draggable urgency **Sections**, and stays visually clean and immediately understandable on first look.

## Solution

A single-user, single-**Board** local web application built with React, Express, TypeScript, and MySQL. Opening the app lands directly on the **Board** with no login or authentication. The **Board** starts pre-seeded with three urgency-based **Sections** (**Urgent**, **Next Up**, and **Someday**) that the user can freely add to, rename, reorder horizontally, or delete. Inside each **Section**, the user can rapidly capture **Tasks** via inline quick-add, drag **Tasks** between **Sections**, click any **Task** to edit its details or assign a **Color Label** in a modal, check **Tasks** off so completed items sink cleanly to the bottom of their **Section**, and filter **Tasks** across the **Board** in real time using a header search bar.

## User Stories

1. As a personal user, I want to open the app and immediately see my **Board** without logging in, so that there is zero friction between thinking of a **Task** and recording it.
2. As a personal user, I want the **Board** to come pre-seeded with **Urgent**, **Next Up**, and **Someday** **Sections** on initial database setup, so that I have an immediately useful urgency structure on first launch.
3. As a personal user, I want a clean Light Mode interface with a soft neutral **Board** canvas and crisp **Task** surfaces, so that my **Board** feels calm and easy to scan at first glance.
4. As a personal user, I want to add a new **Section** from the header, so that I can tailor the **Board** to my own workflow beyond the starter **Sections**.
5. As a personal user, I want newly created **Sections** to appear at the right end of the **Board**, so that their placement is predictable.
6. As a personal user, I want to rename any **Section** inline from its header, so that I can adjust my buckets quickly without opening a separate dialog.
7. As a personal user, I want blank **Section** names to be rejected when creating or renaming a **Section**, so that my **Board** never ends up with untitled **Sections**.
8. As a personal user, I want to drag and drop **Sections** horizontally to reorder them freely, so that I can arrange my **Board** in whatever left-to-right order makes sense to me.
9. As a personal user, I want my **Section** order to persist in MySQL across page reloads, so that my layout stays how I arranged it.
10. As a personal user, I want to delete an empty **Section** permanently, so that I can remove buckets I no longer need.
11. As a personal user, I want a confirmation dialog showing the exact **Task** count when deleting a non-empty **Section**, so that I do not accidentally lose **Tasks**.
12. As a personal user, I want confirming deletion of a non-empty **Section** to permanently delete that **Section** and cascade-delete all **Tasks** inside it, so that cleanup is fast and decisive.
13. As a personal user, I want to be able to delete every **Section** on the **Board** and see a clean empty-**Board** state with a prominent "+ Add Section" prompt, so that the app never blocks me or silently resurrects deleted starter **Sections**.
14. As a personal user, I want an inline quick-add input inside each **Section** where I can type a title and press Enter to create a **Task**, so that capturing new **Tasks** takes seconds.
15. As a personal user, I want the quick-add input to clear automatically after submitting a **Task**, so that I can enter multiple **Tasks** in a row effortlessly.
16. As a personal user, I want empty or whitespace-only **Task** titles to be prevented on creation and edit, so that blank **Tasks** cannot clutter my **Board**.
17. As a personal user, I want newly created **Tasks** to appear at the top of the active **Tasks** in their **Section**, so that I immediately see what I just added.
18. As a personal user, I want to click any **Task** to open an edit modal displaying its title, optional description, **Color Label** picker, and delete action, so that the **Board** stays uncluttered while full details remain one click away.
19. As a personal user, I want to edit a **Task**'s title and description in the edit modal and save my changes to MySQL, so that I can refine details as my plans evolve.
20. As a personal user, I want to dismiss the edit modal without saving (via Cancel, backdrop click, or Escape), so that accidental clicks never overwrite my **Task**.
21. As a personal user, I want to assign at most one **Color Label** to a **Task** from a fixed 6-color palette (Red, Orange, Yellow, Green, Blue, Purple), so that I can visually group **Tasks** by context without duplicating urgency.
22. As a personal user, I want to clear an existing **Color Label** back to none, so that **Color Labels** remain completely optional.
23. As a personal user, I want a **Task**'s **Color Label** to render as a clear visual color accent on the **Board**, so that I can spot related **Tasks** across **Sections** at a glance.
24. As a personal user, I want to hard-delete a **Task** from its edit modal, so that unwanted **Tasks** are permanently removed from both the **Board** and MySQL.
25. As a personal user, I want an inline checkbox directly on each **Task** so that I can mark it completed without opening the edit modal.
26. As a personal user, I want completed **Tasks** to automatically sink to the bottom of their **Section** with muted styling and strikethrough text, so that active work stays front and center while finished work remains visible for reference.
27. As a personal user, I want active **Tasks** within a **Section** to be sorted newest-first and completed **Tasks** at the bottom to be sorted most-recently-completed first, so that ordering is automatic and predictable without manual sorting.
28. As a personal user, I want to uncheck a completed **Task** so that it pops back up into the active **Tasks** list at the top of its **Section**.
29. As a personal user, I want to drag and drop a **Task** from one **Section** into another **Section** (including into an empty **Section**), so that I can reprioritize work smoothly like in Trello.
30. As a personal user, I want dragging a completed **Task** into another **Section** to keep it completed at the bottom of the target **Section**, so that moving a finished **Task** does not unexpectedly reopen it.
31. As a personal user, I want smooth drag-and-drop previews when dragging **Sections** or **Tasks**, so that it is always clear what I am moving and where it will land.
32. As a personal user, I want a search input in the **Board** header that filters **Tasks** across all **Sections** as I type, so that I can quickly find a specific **Task** on a busy **Board**.
33. As a personal user, I want header search to match case-insensitively against both **Task** title and description, so that I can find **Tasks** even if I only remember a detail from the description.
34. As a personal user, I want all **Sections** to remain visible while searching—with **Sections** containing no matching **Tasks** displayed as empty—so that the **Board** layout stays spatially stable and never jumps around.
35. As a personal user, I want to clear the search query easily to restore all **Tasks**, so that I can jump back to the full **Board** in one action.
36. As a personal user, I want to still be able to complete, edit, add, and drag visible **Tasks** while a search filter is active, so that search never locks me out of managing my **Board**.
37. As a personal user, I want all **Board** changes to persist reliably in my local MySQL database and survive browser refreshes, so that my **Tasks** are never lost.
38. As a personal user, I want clear, non-blocking error feedback if the backend API or MySQL database is unreachable, so that I know when a change failed to save.

## Implementation Decisions

### Architecture & Workspace Layout
- **Monorepo structure**: A single TypeScript repository containing two independent packages—a React frontend (Vite + TypeScript + Tailwind CSS) and an Express backend (Express + TypeScript + `mysql2`).
- **Local-only, no authentication**: Per ADR 0001, the app runs strictly on `localhost` with zero authentication, login UI, or user ownership columns.
- **Raw SQL with `mysql2`**: Per ADR 0002, the backend uses `mysql2` connection pooling with parameterized raw SQL queries and a standalone SQL schema/seed script rather than an ORM.

### Database Schema (MySQL)
- **Two tables only**: `sections` and `tasks`, connected by a foreign key with `ON DELETE CASCADE` so deleting a **Section** atomically removes its **Tasks**.
- **`sections` table**:
  - `id`: Auto-increment primary key.
  - `title`: Required non-empty `VARCHAR` (trimmed).
  - `position`: Integer ordering column (`0, 1, 2, ...`) controlling horizontal **Board** order.
  - `created_at` / `updated_at`: Automatic timestamps.
- **`tasks` table**:
  - `id`: Auto-increment primary key.
  - `section_id`: Required foreign key referencing `sections.id` with `ON DELETE CASCADE`.
  - `title`: Required non-empty `VARCHAR`.
  - `description`: Nullable `TEXT`.
  - `color_label`: Nullable enum or short `VARCHAR` restricted to the fixed 6-color palette (`red`, `orange`, `yellow`, `green`, `blue`, `purple`) or `NULL`.
  - `is_completed`: Boolean (`TINYINT(1)`, default `0`).
  - `completed_at`: Nullable `TIMESTAMP`, set when `is_completed` transitions to true and cleared to `NULL` when unchecked.
  - `created_at` / `updated_at`: Automatic timestamps.
- **Initial seeding**: The schema/seed script inserts the three starter **Sections** (`Urgent`, `Next Up`, `Someday` at positions `0`, `1`, `2`) once during database initialization. The application runtime never auto-recreates starter **Sections** when the `sections` table is empty.

### Backend API Contracts (Express REST API)
- **Board fetch**: `GET /api/board` returns all **Sections** ordered by `position ASC` along with their **Tasks** ordered by `is_completed ASC`, active **Tasks** by `created_at DESC`, and completed **Tasks** by `completed_at DESC`.
- **Section endpoints**:
  - `POST /api/sections`: Creates a **Section** with a validated non-empty `title`, assigning `position = MAX(position) + 1` (or `0` if empty).
  - `PATCH /api/sections/:id`: Renames a **Section** (`title` validated non-empty).
  - `PUT /api/sections/reorder`: Accepts an ordered list of **Section** IDs and updates their `position` values atomically inside a MySQL transaction.
  - `DELETE /api/sections/:id`: Hard-deletes the **Section** (relying on `ON DELETE CASCADE` for its **Tasks**).
- **Task endpoints**:
  - `POST /api/tasks`: Creates a **Task** inside a valid `section_id` with a non-empty `title` (optional `description`, optional `color_label`).
  - `PATCH /api/tasks/:id`: Updates any subset of `title`, `description`, `color_label`, `section_id`, or `is_completed`. When `is_completed` changes to `true`, the server stamps `completed_at = NOW()`; when changed to `false`, the server clears `completed_at = NULL`. Moving a **Task** to another `section_id` leaves `is_completed` and `completed_at` untouched.
  - `DELETE /api/tasks/:id`: Hard-deletes the **Task**.
- **Validation & error responses**: Return `400` for invalid payloads (blank titles, unknown `color_label`, invalid reorder list), `404` for nonexistent **Section** or **Task** IDs, and `500` for unexpected database errors, using a consistent JSON error shape.

### Frontend Architecture & Interactions
- **Drag-and-drop (`@dnd-kit`)**: Use `@dnd-kit/core` and `@dnd-kit/sortable` to support two distinct draggable types on the same **Board**:
  - **Sections** reorder horizontally via sortable drag handles on **Section** headers; dropping calls `PUT /api/sections/reorder`.
  - **Tasks** drag only between **Sections** (each **Section** acts as a droppable container, including empty **Sections**); dropping onto a different **Section** calls `PATCH /api/tasks/:id` with the new `section_id`. Manual within-**Section** **Task** reordering is intentionally disabled so automatic active/completed sorting stays deterministic.
  - Render a `DragOverlay` for smooth visual drag previews.
- **Deterministic Task sorting**: Both backend responses and client-side state updates apply the exact same sort rule within each **Section**: active **Tasks** first (`created_at` descending), followed by completed **Tasks** (`completed_at` descending).
- **Client-side search**: Maintain the search query in React state in the **Board** header. Filter each **Section**'s displayed **Tasks** by case-insensitive substring match on `title` or `description`. Always render all **Sections** regardless of whether they have matching **Tasks**.
- **UI components & styling**: Styled with Tailwind CSS in a clean Light Mode palette:
  - Header bar: App title, live search input with clear button, and "+ Add Section" button.
  - **Section** column: Drag handle + inline-editable title, **Task** count indicator, delete button (immediate delete if empty; confirmation dialog with **Task** count if non-empty), inline quick-add input, and sorted **Task** list.
  - **Task** item: Optional **Color Label** visual accent, completion checkbox, title (muted + strikethrough when completed), subtle description indicator if a description exists, and click handler to open the edit modal.
  - **Task** edit modal: Title input, Description textarea, fixed 6-color swatch picker (plus "None"), Save/Cancel actions, and Hard Delete button.

## Testing Decisions

### What Makes a Good Test
- Tests verify **external, user-visible behavior** and **HTTP/database contracts**, never internal implementation details (no testing private helper functions, React internal state hooks, or mocked SQL query strings).
- Every test exercises the highest practical seam so refactoring internal code never breaks tests unless observable behavior changes.

### Testing Seams
1. **Backend Integration Seam (Express HTTP API + Real Test MySQL Database)**:
   - Uses `Vitest` + `Supertest` against the Express app connected to a dedicated local test MySQL database (reset between tests using the real schema).
   - Covers: initial **Board** loading and sorting (active newest-first, completed at bottom sorted by `completed_at` desc), **Section** CRUD, transactional **Section** reordering, cascade hard-delete of non-empty **Sections**, empty **Board** behavior (no auto-reseed), **Task** CRUD, **Color Label** validation, completion toggling and timestamp stamping/clearing, moving completed and active **Tasks** across **Sections**, and `400`/`404` error contracts.
2. **Frontend UI Seam (Rendered React Board + Stubbed HTTP Boundary)**:
   - Uses `Vitest` + `React Testing Library` rendering the full **Board** UI while stubbing only the HTTP API boundary (e.g., via MSW or fetch stub).
   - Covers: initial **Board** render, empty **Board** state, adding/renaming/confirm-cascade-deleting **Sections**, inline quick-add **Task** creation, opening the edit modal to update title/description/**Color Label** or hard-delete a **Task**, toggling completion checkboxes and verifying completed **Tasks** move to the bottom, and typing in the header search bar to verify Title + Description matching while all **Sections** remain visible (with non-matching **Sections** rendered empty).
3. **Optional Full-Stack E2E Seam**:
   - If browser-level verification of `@dnd-kit` pointer drag-and-drop is desired later, a thin Playwright suite can run against the live Vite + Express + test MySQL stack.

### Prior Art
- This is a greenfield repository with no existing test suites; these two seams establish the baseline testing pattern for the project.

## Out of Scope

- Login, user accounts, authentication, or multi-user sharing.
- Multiple **Boards** or board switching.
- Remote hosting, cloud deployment, or public network exposure.
- Manual drag-and-drop reordering of **Tasks** within the same **Section**.
- Due dates, reminders, notifications, checklists, subtasks, attachments, or comments on **Tasks**.
- Custom user-managed labels or multiple **Color Labels** per **Task**.
- Soft-delete, archiving, trash bin, or undo history.
- Dark Mode or theme switching.
- Server-side search endpoints or **Color Label** filtering in the header.

## Further Notes

- **Canonical terminology**: Follow [GLOSSARY.md](file:///C:/Users/Maulana/.gemini/antigravity/scratch/personal-todo/GLOSSARY.md) strictly across UI copy, API routes, database tables, and TypeScript types (**Board**, **Section**, **Task**, **Color Label**).
- **Architectural records**: Respect [0001-local-only-no-auth.md](file:///C:/Users/Maulana/.gemini/antigravity/scratch/personal-todo/docs/adr/0001-local-only-no-auth.md) and [0002-raw-sql-mysql2-over-orm.md](file:///C:/Users/Maulana/.gemini/antigravity/scratch/personal-todo/docs/adr/0002-raw-sql-mysql2-over-orm.md) during implementation.
- **Local setup expectation**: Provide a clear environment variable example (MySQL host, port, user, password, database name, and test database name) and npm scripts to initialize the schema and run frontend, backend, and tests locally.
