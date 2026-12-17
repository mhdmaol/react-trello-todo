import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  resetTestDatabase,
  setupTestContext,
  teardownTestContext,
  type TestContext,
} from './helpers.js';

const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('Task CRUD, Color Labels, Completion & Cross-Section Move API', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await setupTestContext();
  });

  beforeEach(async () => {
    await resetTestDatabase(ctx.pool, { seed: true });
  });

  afterAll(async () => {
    await teardownTestContext(ctx);
  });

  it('POST /api/tasks creates a Task with trimmed title, normalized description, and optional Color Label', async () => {
    const res = await request(ctx.app)
      .post('/api/tasks')
      .send({
        sectionId: 1,
        title: '  Buy groceries  ',
        description: '  Milk and eggs  ',
        colorLabel: 'green',
      });

    expect(res.status).toBe(201);
    expect(res.body.task).toMatchObject({
      sectionId: 1,
      title: 'Buy groceries',
      description: 'Milk and eggs',
      colorLabel: 'green',
      isCompleted: false,
      completedAt: null,
    });
    expect(res.body.task.createdAt).toMatch(ISO_UTC_REGEX);
    expect(res.body.task.updatedAt).toMatch(ISO_UTC_REGEX);

    const blankDescRes = await request(ctx.app)
      .post('/api/tasks')
      .send({
        sectionId: 1,
        title: 'Minimal task',
        description: '   ',
      });
    expect(blankDescRes.status).toBe(201);
    expect(blankDescRes.body.task.description).toBeNull();
    expect(blankDescRes.body.task.colorLabel).toBeNull();
  });

  it('POST /api/tasks validates inputs (400) and nonexistent sectionId (404)', async () => {
    const badColor = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: 'Bad color', colorLabel: 'pink' });
    expect(badColor.status).toBe(400);
    expect(badColor.body.error.code).toBe('VALIDATION_ERROR');

    const blankTitle = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: '   ' });
    expect(blankTitle.status).toBe(400);
    expect(blankTitle.body.error.code).toBe('VALIDATION_ERROR');

    const longTitle = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: 'x'.repeat(256) });
    expect(longTitle.status).toBe(400);
    expect(longTitle.body.error.code).toBe('VALIDATION_ERROR');

    const missingSection = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 999, title: 'Orphan task' });
    expect(missingSection.status).toBe(404);
    expect(missingSection.body.error.code).toBe('NOT_FOUND');
  });

  it('PATCH /api/tasks/:id supports partial updates and clearing description/colorLabel to null', async () => {
    const created = await request(ctx.app)
      .post('/api/tasks')
      .send({
        sectionId: 1,
        title: 'Initial',
        description: 'Some notes',
        colorLabel: 'purple',
      });
    const taskId = created.body.task.id;

    const updated = await request(ctx.app)
      .patch(`/api/tasks/${taskId}`)
      .send({
        title: 'Updated title',
        description: null,
        colorLabel: null,
      });

    expect(updated.status).toBe(200);
    expect(updated.body.task).toMatchObject({
      id: taskId,
      sectionId: 1,
      title: 'Updated title',
      description: null,
      colorLabel: null,
      isCompleted: false,
      completedAt: null,
    });

    const setColor = await request(ctx.app)
      .patch(`/api/tasks/${taskId}`)
      .send({ colorLabel: 'orange' });
    expect(setColor.status).toBe(200);
    expect(setColor.body.task.colorLabel).toBe('orange');
    expect(setColor.body.task.title).toBe('Updated title');
  });

  it('PATCH /api/tasks/:id rejects empty body, invalid fields (400), and missing task/section (404)', async () => {
    const created = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: 'Task A' });
    const taskId = created.body.task.id;

    expect((await request(ctx.app).patch(`/api/tasks/${taskId}`).send({})).status).toBe(400);
    expect(
      (await request(ctx.app).patch(`/api/tasks/${taskId}`).send({ colorLabel: 'black' })).status,
    ).toBe(400);
    expect(
      (await request(ctx.app).patch(`/api/tasks/${taskId}`).send({ isCompleted: 'yes' })).status,
    ).toBe(400);
    expect((await request(ctx.app).patch('/api/tasks/0').send({ title: 'X' })).status).toBe(400);
    expect((await request(ctx.app).patch('/api/tasks/999').send({ title: 'X' })).status).toBe(404);
    expect(
      (await request(ctx.app).patch(`/api/tasks/${taskId}`).send({ sectionId: 999 })).status,
    ).toBe(404);
  });

  it('toggling isCompleted stamps, preserves when unchanged, and clears completedAt', async () => {
    const created = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: 'Finish report' });
    const taskId = created.body.task.id;

    const completed = await request(ctx.app)
      .patch(`/api/tasks/${taskId}`)
      .send({ isCompleted: true });
    expect(completed.status).toBe(200);
    expect(completed.body.task.isCompleted).toBe(true);
    expect(completed.body.task.completedAt).toMatch(ISO_UTC_REGEX);
    const stampedAt = completed.body.task.completedAt;

    await delay(15);

    // Sending unchanged isCompleted: true must preserve existing completedAt
    const unchanged = await request(ctx.app)
      .patch(`/api/tasks/${taskId}`)
      .send({ isCompleted: true, title: 'Finish quarterly report' });
    expect(unchanged.status).toBe(200);
    expect(unchanged.body.task.isCompleted).toBe(true);
    expect(unchanged.body.task.completedAt).toBe(stampedAt);

    // Unchecking clears completedAt to null
    const unchecked = await request(ctx.app)
      .patch(`/api/tasks/${taskId}`)
      .send({ isCompleted: false });
    expect(unchecked.status).toBe(200);
    expect(unchecked.body.task.isCompleted).toBe(false);
    expect(unchecked.body.task.completedAt).toBeNull();
  });

  it('moving active and completed Tasks across Sections preserves completion state and updates Board sort order', async () => {
    const t1 = (
      await request(ctx.app).post('/api/tasks').send({ sectionId: 1, title: 'Task 1' })
    ).body.task;
    await delay(15);
    const t2 = (
      await request(ctx.app).post('/api/tasks').send({ sectionId: 1, title: 'Task 2' })
    ).body.task;
    await delay(15);
    const t3 = (
      await request(ctx.app).post('/api/tasks').send({ sectionId: 1, title: 'Task 3' })
    ).body.task;

    // Complete Task 3 first, then Task 1 later -> Task 1 should appear above Task 3 in completed area
    await request(ctx.app).patch(`/api/tasks/${t3.id}`).send({ isCompleted: true });
    await delay(15);
    const completedT1 = (
      await request(ctx.app).patch(`/api/tasks/${t1.id}`).send({ isCompleted: true })
    ).body.task;

    let boardRes = await request(ctx.app).get('/api/board');
    expect(boardRes.body.sections[0].tasks.map((t: { title: string }) => t.title)).toEqual([
      'Task 2',
      'Task 1',
      'Task 3',
    ]);

    // Move completed Task 1 to Section 2 -> stays completed with same completedAt
    const movedCompleted = await request(ctx.app)
      .patch(`/api/tasks/${t1.id}`)
      .send({ sectionId: 2 });
    expect(movedCompleted.status).toBe(200);
    expect(movedCompleted.body.task.sectionId).toBe(2);
    expect(movedCompleted.body.task.isCompleted).toBe(true);
    expect(movedCompleted.body.task.completedAt).toBe(completedT1.completedAt);

    // Move active Task 2 to Section 2 -> stays active above completed Task 1
    const movedActive = await request(ctx.app)
      .patch(`/api/tasks/${t2.id}`)
      .send({ sectionId: 2 });
    expect(movedActive.status).toBe(200);
    expect(movedActive.body.task.isCompleted).toBe(false);
    expect(movedActive.body.task.completedAt).toBeNull();

    boardRes = await request(ctx.app).get('/api/board');
    expect(boardRes.body.sections[1].tasks.map((t: { title: string }) => t.title)).toEqual([
      'Task 2',
      'Task 1',
    ]);

    // Uncheck Task 3 in Section 1 -> pops back to active
    await request(ctx.app).patch(`/api/tasks/${t3.id}`).send({ isCompleted: false });
    boardRes = await request(ctx.app).get('/api/board');
    expect(boardRes.body.sections[0].tasks).toHaveLength(1);
    expect(boardRes.body.sections[0].tasks[0].isCompleted).toBe(false);
  });

  it('DELETE /api/tasks/:id hard-deletes a Task and handles 400/404', async () => {
    const created = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: 'Delete me' });
    const taskId = created.body.task.id;

    const delRes = await request(ctx.app).delete(`/api/tasks/${taskId}`);
    expect(delRes.status).toBe(204);
    expect(delRes.text).toBe('');

    expect((await request(ctx.app).delete(`/api/tasks/${taskId}`)).status).toBe(404);
    expect((await request(ctx.app).delete('/api/tasks/-5')).status).toBe(400);
  });
});
