import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  resetTestDatabase,
  setupTestContext,
  teardownTestContext,
  type TestContext,
} from './helpers.js';

describe('Section CRUD & Transactional Reordering API', () => {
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

  it('POST /api/sections appends a new Section at MAX(position) + 1 with tasks: []', async () => {
    const res = await request(ctx.app)
      .post('/api/sections')
      .send({ title: '  Errands  ' });

    expect(res.status).toBe(201);
    expect(res.body.section).toMatchObject({
      title: 'Errands',
      position: 3,
      tasks: [],
    });
    expect(res.body.section.id).toBeTypeOf('number');
  });

  it('POST /api/sections assigns position 0 when Board is empty', async () => {
    await resetTestDatabase(ctx.pool, { seed: false });

    const res = await request(ctx.app)
      .post('/api/sections')
      .send({ title: 'First Section' });

    expect(res.status).toBe(201);
    expect(res.body.section).toMatchObject({
      title: 'First Section',
      position: 0,
      tasks: [],
    });
  });

  it('POST /api/sections rejects blank and oversized titles with 400 VALIDATION_ERROR', async () => {
    const blankRes = await request(ctx.app)
      .post('/api/sections')
      .send({ title: '   ' });
    expect(blankRes.status).toBe(400);
    expect(blankRes.body.error.code).toBe('VALIDATION_ERROR');

    const longRes = await request(ctx.app)
      .post('/api/sections')
      .send({ title: 'a'.repeat(101) });
    expect(longRes.status).toBe(400);
    expect(longRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PATCH /api/sections/:id renames an existing Section and handles 400/404', async () => {
    const res = await request(ctx.app)
      .patch('/api/sections/1')
      .send({ title: '  Do Now  ' });

    expect(res.status).toBe(200);
    expect(res.body.section).toMatchObject({
      id: 1,
      title: 'Do Now',
      position: 0,
    });
    expect(res.body.section).not.toHaveProperty('tasks');

    const invalidIdRes = await request(ctx.app)
      .patch('/api/sections/0')
      .send({ title: 'Valid' });
    expect(invalidIdRes.status).toBe(400);
    expect(invalidIdRes.body.error.code).toBe('VALIDATION_ERROR');

    const blankTitleRes = await request(ctx.app)
      .patch('/api/sections/1')
      .send({ title: '' });
    expect(blankTitleRes.status).toBe(400);
    expect(blankTitleRes.body.error.code).toBe('VALIDATION_ERROR');

    const missingRes = await request(ctx.app)
      .patch('/api/sections/999')
      .send({ title: 'Missing' });
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('NOT_FOUND');
  });

  it('PUT /api/sections/reorder atomically updates Section positions', async () => {
    const res = await request(ctx.app)
      .put('/api/sections/reorder')
      .send({ sectionIds: [3, 1, 2] });

    expect(res.status).toBe(200);
    expect(res.body.sections.map((s: { id: number; position: number }) => ({
      id: s.id,
      position: s.position,
    }))).toEqual([
      { id: 3, position: 0 },
      { id: 1, position: 1 },
      { id: 2, position: 2 },
    ]);

    const boardRes = await request(ctx.app).get('/api/board');
    expect(boardRes.body.sections.map((s: { id: number }) => s.id)).toEqual([3, 1, 2]);
  });

  it('PUT /api/sections/reorder rejects duplicate, missing, or unknown IDs without mutating order', async () => {
    const duplicateRes = await request(ctx.app)
      .put('/api/sections/reorder')
      .send({ sectionIds: [1, 1, 2] });
    expect(duplicateRes.status).toBe(400);
    expect(duplicateRes.body.error.code).toBe('VALIDATION_ERROR');

    const missingRes = await request(ctx.app)
      .put('/api/sections/reorder')
      .send({ sectionIds: [1, 2] });
    expect(missingRes.status).toBe(400);
    expect(missingRes.body.error.code).toBe('VALIDATION_ERROR');

    const unknownRes = await request(ctx.app)
      .put('/api/sections/reorder')
      .send({ sectionIds: [1, 2, 999] });
    expect(unknownRes.status).toBe(400);
    expect(unknownRes.body.error.code).toBe('VALIDATION_ERROR');

    const boardRes = await request(ctx.app).get('/api/board');
    expect(boardRes.body.sections.map((s: { id: number }) => s.id)).toEqual([1, 2, 3]);
  });

  it('DELETE /api/sections/:id cascade-deletes Tasks and allows emptying the entire Board', async () => {
    const taskRes = await request(ctx.app)
      .post('/api/tasks')
      .send({ sectionId: 1, title: 'Task inside Urgent' });
    expect(taskRes.status).toBe(201);

    const deleteRes = await request(ctx.app).delete('/api/sections/1');
    expect(deleteRes.status).toBe(204);
    expect(deleteRes.text).toBe('');

    const [remainingTasks] = await ctx.pool.query('SELECT id FROM tasks WHERE section_id = 1');
    expect(remainingTasks).toEqual([]);

    expect((await request(ctx.app).delete('/api/sections/1')).status).toBe(404);
    expect((await request(ctx.app).delete('/api/sections/abc')).status).toBe(400);

    expect((await request(ctx.app).delete('/api/sections/2')).status).toBe(204);
    expect((await request(ctx.app).delete('/api/sections/3')).status).toBe(204);

    const emptyBoardRes = await request(ctx.app).get('/api/board');
    expect(emptyBoardRes.status).toBe(200);
    expect(emptyBoardRes.body).toEqual({ sections: [] });
  });
});
