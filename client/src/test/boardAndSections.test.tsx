import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { installFetchStub } from './mockApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Board layout & Section management (Ticket 04)', () => {
  it('renders the Board header and all Sections in horizontal position order on initial load', async () => {
    installFetchStub();

    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Personal Todo Board' }),
    ).toBeInTheDocument();

    const sections = await screen.findAllByRole('region');
    expect(sections.map((el) => el.getAttribute('aria-label'))).toEqual([
      'Section Urgent',
      'Section Next Up',
      'Section Someday',
    ]);
    expect(
      screen.getAllByRole('button', { name: '+ Add Section' }).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('renders a clear empty-Board prompt with a prominent + Add Section button when zero Sections exist', async () => {
    installFetchStub({ initialSections: [] });

    render(<App />);

    expect(await screen.findByText('Your Board is empty')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: '+ Add Section' }).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('creates a new Section appended to the right and rejects blank Section names', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });

    await user.click(
      screen.getAllByRole('button', { name: '+ Add Section' })[0],
    );
    const dialog = screen.getByRole('dialog');

    // Attempt blank submission
    await user.type(within(dialog).getByLabelText('Section title'), '   ');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create Section' }),
    );

    expect(
      within(dialog).getByText('Section title cannot be empty.'),
    ).toBeInTheDocument();
    expect(
      server.requests.filter((r) => r.method === 'POST'),
    ).toHaveLength(0);

    // Submit valid Section name
    await user.clear(within(dialog).getByLabelText('Section title'));
    await user.type(within(dialog).getByLabelText('Section title'), 'Errands');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create Section' }),
    );

    expect(
      await screen.findByRole('region', { name: 'Section Errands' }),
    ).toBeInTheDocument();

    const sections = screen.getAllByRole('region');
    expect(sections.map((el) => el.getAttribute('aria-label'))).toEqual([
      'Section Urgent',
      'Section Next Up',
      'Section Someday',
      'Section Errands',
    ]);
  });

  it('renames a Section inline on Enter, cancels on Escape, and rejects blank names', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    // Click title to edit, then press Escape to cancel
    await user.click(within(urgentSection).getByRole('button', { name: 'Urgent' }));
    const input = within(urgentSection).getByLabelText('Rename Section');
    await user.clear(input);
    await user.type(input, 'Temporary Name{Escape}');

    expect(
      within(urgentSection).getByRole('button', { name: 'Urgent' }),
    ).toBeInTheDocument();
    expect(
      server.requests.filter((r) => r.method === 'PATCH'),
    ).toHaveLength(0);

    // Reject blank rename
    await user.click(within(urgentSection).getByRole('button', { name: 'Urgent' }));
    const blankInput = within(urgentSection).getByLabelText('Rename Section');
    await user.clear(blankInput);
    await user.type(blankInput, '   {Enter}');

    expect(
      within(urgentSection).getByText('Section title cannot be empty.'),
    ).toBeInTheDocument();
    expect(
      server.requests.filter((r) => r.method === 'PATCH'),
    ).toHaveLength(0);

    // Valid rename on Enter
    await user.clear(blankInput);
    await user.type(blankInput, 'Do Now{Enter}');

    expect(
      await screen.findByRole('region', { name: 'Section Do Now' }),
    ).toBeInTheDocument();
    expect(server.requests).toContainEqual({
      method: 'PATCH',
      url: '/api/sections/1',
      body: { title: 'Do Now' },
    });
  });

  it('deletes an empty Section immediately without a confirmation dialog', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const somedaySection = await screen.findByRole('region', {
      name: 'Section Someday',
    });

    await user.click(
      within(somedaySection).getByRole('button', {
        name: 'Delete section Someday',
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Section Someday' }),
    ).not.toBeInTheDocument();
    expect(server.requests).toContainEqual({
      method: 'DELETE',
      url: '/api/sections/3',
      body: undefined,
    });
  });

  it('requires confirmation showing Section title and exact Task count before deleting a non-empty Section', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    await user.click(
      within(urgentSection).getByRole('button', {
        name: 'Delete section Urgent',
      }),
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Delete Section “Urgent”?');
    expect(dialog).toHaveTextContent('3 Tasks');

    // Cancel keeps Section
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Section Urgent' }),
    ).toBeInTheDocument();
    expect(
      server.requests.filter((r) => r.method === 'DELETE'),
    ).toHaveLength(0);

    // Re-open and confirm cascade delete
    await user.click(
      within(urgentSection).getByRole('button', {
        name: 'Delete section Urgent',
      }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete Section',
      }),
    );

    expect(
      screen.queryByRole('region', { name: 'Section Urgent' }),
    ).not.toBeInTheDocument();
    expect(server.requests).toContainEqual({
      method: 'DELETE',
      url: '/api/sections/1',
      body: undefined,
    });
  });

  it('displays a dismissible, non-blocking error banner when an API request fails', async () => {
    const user = userEvent.setup();
    installFetchStub({
      failNext: {
        method: 'GET',
        pathIncludes: '/api/board',
        status: 500,
        error: {
          error: {
            code: 'INTERNAL_ERROR',
            message: 'MySQL server is unreachable',
          },
        },
      },
    });

    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('MySQL server is unreachable');

    // Header and Board remain interactive
    expect(
      screen.getByRole('heading', { name: 'Personal Todo Board' }),
    ).toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
