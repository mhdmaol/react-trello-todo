import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { installFetchStub } from './mockApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

function getTaskTitlesInSection(sectionEl: HTMLElement): string[] {
  return within(sectionEl)
    .getAllByTestId(/^task-item-/)
    .map((el) => el.querySelector('p')?.textContent ?? '');
}

describe('Task quick-add, edit modal, Color Labels & completion sorting (Ticket 05)', () => {
  it('supports inline quick-add, clears input, rejects blank titles, and places new active Tasks at the top', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    const quickAddInput = within(urgentSection).getByLabelText(
      'Add a Task to Urgent',
    );

    // Reject blank input
    await user.type(quickAddInput, '   {Enter}');
    expect(
      within(urgentSection).getByText('Task title cannot be empty.'),
    ).toBeInTheDocument();
    expect(
      server.requests.filter((r) => r.method === 'POST' && r.url === '/api/tasks'),
    ).toHaveLength(0);

    // Valid quick-add
    await user.clear(quickAddInput);
    await user.type(quickAddInput, 'Book flight tickets{Enter}');

    expect(
      await within(urgentSection).findByText('Book flight tickets'),
    ).toBeInTheDocument();
    expect(quickAddInput).toHaveValue('');
    expect(quickAddInput).toHaveFocus();

    // Newest active Task appears at the top, completed Task stays at the bottom
    expect(getTaskTitlesInSection(urgentSection)).toEqual([
      'Book flight tickets',
      'Pay electricity bill',
      'Call dentist',
      'Submit tax form',
    ]);
  });

  it('renders description indicator and Color Label accent on Tasks', async () => {
    installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    const billTask = within(urgentSection).getByTestId('task-item-10');
    expect(billTask).toHaveAttribute('data-color-label', 'red');
    expect(
      within(billTask).getByLabelText('Color Label: Red'),
    ).toBeInTheDocument();
    expect(
      within(billTask).getByLabelText('Has description'),
    ).toBeInTheDocument();

    const dentistTask = within(urgentSection).getByTestId('task-item-11');
    expect(dentistTask).toHaveAttribute('data-color-label', '');
    expect(
      within(dentistTask).queryByLabelText('Has description'),
    ).not.toBeInTheDocument();
  });

  it('sinks completed Tasks to the bottom sorted by completedAt DESC with strikethrough and restores unchecked Tasks to active group', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    // Initial order: active newest-first, then completed
    expect(getTaskTitlesInSection(urgentSection)).toEqual([
      'Pay electricity bill',
      'Call dentist',
      'Submit tax form',
    ]);

    // Check "Call dentist" -> sinks to top of completed group (most recently completed)
    const dentistCheckbox = within(urgentSection).getByRole('checkbox', {
      name: 'Mark "Call dentist" as complete',
    });
    await user.click(dentistCheckbox);

    // Clicking checkbox must not open the edit modal
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    expect(server.requests).toContainEqual({
      method: 'PATCH',
      url: '/api/tasks/11',
      body: { isCompleted: true },
    });

    expect(getTaskTitlesInSection(urgentSection)).toEqual([
      'Pay electricity bill',
      'Call dentist',
      'Submit tax form',
    ]);

    const dentistTitle = within(urgentSection).getByText('Call dentist');
    expect(dentistTitle).toHaveClass('line-through');

    // Now check "Pay electricity bill" -> sinks above "Call dentist" in completed group
    await user.click(
      within(urgentSection).getByRole('checkbox', {
        name: 'Mark "Pay electricity bill" as complete',
      }),
    );

    expect(getTaskTitlesInSection(urgentSection)).toEqual([
      'Pay electricity bill',
      'Call dentist',
      'Submit tax form',
    ]);

    // Uncheck "Submit tax form" -> pops back to the top active group!
    await user.click(
      within(urgentSection).getByRole('checkbox', {
        name: 'Mark "Submit tax form" as incomplete',
      }),
    );

    expect(server.requests).toContainEqual({
      method: 'PATCH',
      url: '/api/tasks/12',
      body: { isCompleted: false },
    });

    expect(getTaskTitlesInSection(urgentSection)).toEqual([
      'Submit tax form',
      'Pay electricity bill',
      'Call dentist',
    ]);
    expect(
      within(urgentSection).getByText('Submit tax form'),
    ).not.toHaveClass('line-through');
  });

  it('opens the edit modal to update Title, Description, and Color Label (including clearing Color Label) and rejects blank titles', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    await user.click(within(urgentSection).getByTestId('task-item-10'));
    const dialog = screen.getByRole('dialog');

    // Verify all 6 Color Label swatches + None option are present
    for (const label of ['None', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple']) {
      expect(within(dialog).getByRole('radio', { name: label })).toBeInTheDocument();
    }

    // Reject blank title
    const titleInput = within(dialog).getByLabelText('Title');
    await user.clear(titleInput);
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(
      within(dialog).getByText('Task title cannot be empty.'),
    ).toBeInTheDocument();

    // Update title, description, and Color Label to Purple
    await user.type(titleInput, 'Pay electricity & water bills');
    const descInput = within(dialog).getByLabelText('Description');
    await user.clear(descInput);
    await user.type(descInput, 'Updated billing details');
    await user.click(within(dialog).getByRole('radio', { name: 'Purple' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      within(urgentSection).getByText('Pay electricity & water bills'),
    ).toBeInTheDocument();
    expect(
      within(urgentSection).getByTestId('task-item-10'),
    ).toHaveAttribute('data-color-label', 'purple');

    // Re-open modal and clear Color Label back to None
    await user.click(within(urgentSection).getByTestId('task-item-10'));
    const reopenDialog = screen.getByRole('dialog');
    await user.click(within(reopenDialog).getByRole('radio', { name: 'None' }));
    await user.click(within(reopenDialog).getByRole('button', { name: 'Save' }));

    expect(
      within(urgentSection).getByTestId('task-item-10'),
    ).toHaveAttribute('data-color-label', '');
    expect(server.requests.at(-1)).toEqual({
      method: 'PATCH',
      url: '/api/tasks/10',
      body: {
        title: 'Pay electricity & water bills',
        description: 'Updated billing details',
        colorLabel: null,
      },
    });
  });

  it('dismisses the edit modal without saving via Cancel, backdrop click, or Escape', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    // 1. Cancel button
    await user.click(within(urgentSection).getByTestId('task-item-10'));
    await user.type(
      within(screen.getByRole('dialog')).getByLabelText('Title'),
      ' edited',
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 2. Escape key
    await user.click(within(urgentSection).getByTestId('task-item-10'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 3. Backdrop click
    await user.click(within(urgentSection).getByTestId('task-item-10'));
    await user.click(screen.getByTestId('task-edit-backdrop'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    expect(
      server.requests.filter((r) => r.method === 'PATCH'),
    ).toHaveLength(0);
    expect(
      within(urgentSection).getByText('Pay electricity bill'),
    ).toBeInTheDocument();
  });

  it('hard-deletes a Task directly from the Task item without opening the edit modal', async () => {
    const user = userEvent.setup();
    const server = installFetchStub();

    render(<App />);
    const urgentSection = await screen.findByRole('region', {
      name: 'Section Urgent',
    });

    // Verify the edit modal does not include a Delete Task button
    await user.click(within(urgentSection).getByTestId('task-item-11'));
    expect(
      within(screen.getByRole('dialog')).queryByRole('button', {
        name: 'Delete Task',
      }),
    ).not.toBeInTheDocument();
    await user.keyboard('{Escape}');

    // Delete directly from the Task item
    await user.click(
      within(urgentSection).getByRole('button', {
        name: 'Delete task "Call dentist"',
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      within(urgentSection).queryByTestId('task-item-11'),
    ).not.toBeInTheDocument();
    expect(server.requests).toContainEqual({
      method: 'DELETE',
      url: '/api/tasks/11',
      body: undefined,
    });
  });
});
