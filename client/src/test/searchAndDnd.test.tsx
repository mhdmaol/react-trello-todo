import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { installFetchStub } from './mockApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockBoardGeometry() {
  const sections = screen.getAllByRole('region');
  sections.forEach((sectionEl, idx) => {
    const left = idx * 340;
    const rect = {
      x: left,
      y: 80,
      left,
      top: 80,
      width: 320,
      height: 500,
      right: left + 320,
      bottom: 580,
      toJSON: () => ({}),
    };
    vi.spyOn(sectionEl, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);

    const tasks = within(sectionEl).queryAllByTestId(/^task-item-/);
    tasks.forEach((taskEl, tIdx) => {
      const taskTop = 180 + tIdx * 80;
      const taskRect = {
        x: left + 12,
        y: taskTop,
        left: left + 12,
        top: taskTop,
        width: 296,
        height: 64,
        right: left + 308,
        bottom: taskTop + 64,
        toJSON: () => ({}),
      };
      const draggableWrapper = taskEl.parentElement ?? taskEl;
      vi.spyOn(draggableWrapper, 'getBoundingClientRect').mockReturnValue(
        taskRect as DOMRect,
      );
      vi.spyOn(taskEl, 'getBoundingClientRect').mockReturnValue(
        taskRect as DOMRect,
      );
    });
  });
}

async function flushFrame() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
}

async function dragPointer(
  element: HTMLElement,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  await act(async () => {
    fireEvent(
      element,
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: 1,
        clientX: from.x,
        clientY: from.y,
      }),
    );
  });
  await flushFrame();

  await act(async () => {
    fireEvent(
      document,
      new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: 1,
        clientX: from.x + 12,
        clientY: from.y,
      }),
    );
  });
  await flushFrame();

  await act(async () => {
    fireEvent(
      document,
      new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: 1,
        clientX: to.x,
        clientY: to.y,
      }),
    );
  });
  await flushFrame();

  await act(async () => {
    fireEvent(
      document,
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: 0,
        clientX: to.x,
        clientY: to.y,
      }),
    );
  });
  await flushFrame();
}

describe('Client-side Search & Drag-and-Drop (Ticket 06)', () => {
  it('filters Tasks case-insensitively across Title and Description while keeping all Sections visible, and clears cleanly', async () => {
    const user = userEvent.setup();
    installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });

    const searchInput = screen.getByRole('searchbox', { name: 'Search Tasks' });

    // Search matching Description ("sourdough" is in Buy groceries description)
    await user.type(searchInput, 'SOURDOUGH');

    // All 3 Sections remain visible!
    expect(screen.getAllByRole('region')).toHaveLength(3);

    const urgentSection = screen.getByRole('region', { name: 'Section Urgent' });
    const nextUpSection = screen.getByRole('region', { name: 'Section Next Up' });
    const somedaySection = screen.getByRole('region', { name: 'Section Someday' });

    expect(
      within(nextUpSection).getByText('Buy groceries'),
    ).toBeInTheDocument();
    expect(
      within(urgentSection).getByText('No matching Tasks'),
    ).toBeInTheDocument();
    expect(
      within(somedaySection).getByText('No matching Tasks'),
    ).toBeInTheDocument();

    // Clear search with one-click button
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(searchInput).toHaveValue('');
    expect(
      within(urgentSection).getByText('Pay electricity bill'),
    ).toBeInTheDocument();
    expect(
      within(nextUpSection).getByText('Buy groceries'),
    ).toBeInTheDocument();
  });

  it('allows completing, editing, and adding Tasks while a search filter is active', async () => {
    const user = userEvent.setup();
    installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });

    const searchInput = screen.getByRole('searchbox', { name: 'Search Tasks' });
    await user.type(searchInput, 'electricity');

    const urgentSection = screen.getByRole('region', { name: 'Section Urgent' });

    // Complete visible Task while searching
    await user.click(
      within(urgentSection).getByRole('checkbox', {
        name: 'Mark "Pay electricity bill" as complete',
      }),
    );
    expect(
      within(urgentSection).getByText('Pay electricity bill'),
    ).toHaveClass('line-through');

    // Add a new Task matching search query while searching
    const quickAdd = within(urgentSection).getByLabelText(
      'Add a Task to Urgent',
    );
    await user.type(quickAdd, 'Check electricity meter{Enter}');
    expect(
      await within(urgentSection).findByText('Check electricity meter'),
    ).toBeInTheDocument();
  });

  it('reorders Sections horizontally via drag-and-drop and calls PUT /api/sections/reorder', async () => {
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });
    mockBoardGeometry();

    const urgentHandle = screen.getByRole('button', {
      name: 'Drag section Urgent',
    });

    // Drag Urgent (left: 0..320) onto Next Up (left: 340..660)
    await dragPointer(urgentHandle, { x: 40, y: 100 }, { x: 500, y: 100 });

    await waitFor(() => {
      const order = screen
        .getAllByRole('region')
        .map((el) => el.getAttribute('aria-label'));
      expect(order).toEqual([
        'Section Next Up',
        'Section Urgent',
        'Section Someday',
      ]);
    });

    expect(server.requests).toContainEqual({
      method: 'PUT',
      url: '/api/sections/reorder',
      body: { sectionIds: [2, 1, 3] },
    });
  });

  it('reverts Section order and shows an error banner if PUT /api/sections/reorder fails', async () => {
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });
    mockBoardGeometry();

    server.setFailNext({
      method: 'PUT',
      pathIncludes: '/api/sections/reorder',
      status: 500,
      error: {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to save section order',
        },
      },
    });

    const urgentHandle = screen.getByRole('button', {
      name: 'Drag section Urgent',
    });
    await dragPointer(urgentHandle, { x: 40, y: 100 }, { x: 500, y: 100 });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Failed to save section order');

    const order = screen
      .getAllByRole('region')
      .map((el) => el.getAttribute('aria-label'));
    expect(order).toEqual([
      'Section Urgent',
      'Section Next Up',
      'Section Someday',
    ]);
  });

  it('moves an active Task into an empty Section via drag-and-drop and calls PATCH /api/tasks/:id', async () => {
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });
    mockBoardGeometry();

    const billTask = screen.getByTestId('task-item-10');

    // Drag Task 10 from Section Urgent (left: 0) into empty Section Someday (left: 680)
    await dragPointer(billTask, { x: 100, y: 200 }, { x: 800, y: 200 });

    const somedaySection = screen.getByRole('region', {
      name: 'Section Someday',
    });

    await waitFor(() => {
      expect(
        within(somedaySection).getByText('Pay electricity bill'),
      ).toBeInTheDocument();
    });

    expect(server.requests).toContainEqual({
      method: 'PATCH',
      url: '/api/tasks/10',
      body: { sectionId: 3 },
    });
  });

  it('keeps a completed Task completed at the bottom of the target Section when dragged across Sections', async () => {
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });
    mockBoardGeometry();

    // Task 12 ("Submit tax form") is completed in Section Urgent
    const completedTask = screen.getByTestId('task-item-12');

    // Drag Task 12 onto Section Next Up (left: 340..660), which has active Task "Buy groceries"
    await dragPointer(completedTask, { x: 100, y: 360 }, { x: 450, y: 200 });

    const nextUpSection = screen.getByRole('region', {
      name: 'Section Next Up',
    });

    await waitFor(() => {
      expect(
        within(nextUpSection).getByText('Submit tax form'),
      ).toBeInTheDocument();
    });

    // Active Task stays first, completed Task stays at bottom with strikethrough
    const taskTitles = within(nextUpSection)
      .getAllByTestId(/^task-item-/)
      .map((el) => el.querySelector('p')?.textContent ?? '');
    expect(taskTitles).toEqual(['Buy groceries', 'Submit tax form']);
    expect(within(nextUpSection).getByText('Submit tax form')).toHaveClass(
      'line-through',
    );

    expect(server.requests).toContainEqual({
      method: 'PATCH',
      url: '/api/tasks/12',
      body: { sectionId: 2 },
    });
  });

  it('reverts Task move and displays an error banner if PATCH /api/tasks/:id fails', async () => {
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });
    mockBoardGeometry();

    server.setFailNext({
      method: 'PATCH',
      pathIncludes: '/api/tasks/10',
      status: 500,
      error: {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Could not move Task',
        },
      },
    });

    const billTask = screen.getByTestId('task-item-10');
    await dragPointer(billTask, { x: 100, y: 200 }, { x: 800, y: 200 });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not move Task');

    const urgentSection = screen.getByRole('region', {
      name: 'Section Urgent',
    });
    const somedaySection = screen.getByRole('region', {
      name: 'Section Someday',
    });

    expect(
      within(urgentSection).getByText('Pay electricity bill'),
    ).toBeInTheDocument();
    expect(
      within(somedaySection).queryByText('Pay electricity bill'),
    ).not.toBeInTheDocument();
  });
});
