import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { installFetchStub } from './mockApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('UI logic regressions', () => {
  it('keeps the edit modal open with the user’s edits when saving fails', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgent = await screen.findByRole('region', { name: 'Section Urgent' });
    await user.click(within(urgent).getByText('Call dentist'));

    const titleInput = await screen.findByLabelText('Title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Call dentist tomorrow');

    server.setFailNext({
      method: 'PATCH',
      pathIncludes: '/api/tasks/11',
      status: 500,
      error: { error: { code: 'INTERNAL_ERROR', message: 'Save exploded' } },
    });
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Save exploded')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Call dentist tomorrow');
  });

  it('toggles a Task with the keyboard Space key instead of starting a drag', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    await screen.findByRole('region', { name: 'Section Urgent' });

    const checkbox = screen.getByRole('checkbox', {
      name: 'Mark "Call dentist" as complete',
    });
    checkbox.focus();
    await user.keyboard(' ');

    await waitFor(() =>
      expect(
        server.requests.some(
          (r) =>
            r.method === 'PATCH' &&
            r.url === '/api/tasks/11' &&
            (r.body as { isCompleted?: boolean }).isCompleted === true,
        ),
      ).toBe(true),
    );
  });

  it('commits a Section rename exactly once on Enter', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgent = await screen.findByRole('region', { name: 'Section Urgent' });
    await user.click(within(urgent).getByTitle('Click to rename Section'));
    const input = screen.getByLabelText('Rename Section');
    await user.clear(input);
    await user.type(input, 'Do Now{Enter}');

    await screen.findByRole('region', { name: 'Section Do Now' });
    expect(
      server.requests.filter(
        (r) => r.method === 'PATCH' && r.url === '/api/sections/1',
      ),
    ).toHaveLength(1);
  });

  it('restores a Task whose delete failed without disturbing later deletes', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgent = await screen.findByRole('region', { name: 'Section Urgent' });

    server.setFailNext({
      method: 'DELETE',
      pathIncludes: '/api/tasks/10',
      status: 500,
      error: { error: { code: 'INTERNAL_ERROR', message: 'Delete failed' } },
    });
    await user.click(
      within(urgent).getByRole('button', {
        name: 'Delete task "Pay electricity bill"',
      }),
    );
    await screen.findByText('Delete failed');

    // The failed delete is restored...
    expect(within(urgent).getByText('Pay electricity bill')).toBeInTheDocument();

    // ...and a later successful delete is not resurrected by any rollback.
    await user.click(
      within(urgent).getByRole('button', { name: 'Delete task "Call dentist"' }),
    );
    await waitFor(() =>
      expect(within(urgent).queryByText('Call dentist')).not.toBeInTheDocument(),
    );
    expect(within(urgent).getByText('Pay electricity bill')).toBeInTheDocument();
  });
});
