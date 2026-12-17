import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  resetTestDatabase,
  setupTestContext,
  teardownTestContext,
  type TestContext,
} from './helpers.js';

const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

describe('Health, Board Read API & Error Formatting', () => {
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

  it('GET /api/health returns 200 OK with status ok', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/board returns seeded starter Sections in position order with camelCase fields and UTC timestamps', async () => {
    const res = await request(ctx.app).get('/api/board');

    expect(res.status).toBe(200);
    expect(res.body.sections).toHaveLength(3);
    expect(res.body.sections.map((s: { title: string; position: number }) => ({
      title: s.title,
      position: s.position,
    }))).toEqual([
      { title: 'Urgent', position: 0 },
      { title: 'Next Up', position: 1 },
      { title: 'Someday', position: 2 },
    ]);

    for (const section of res.body.sections) {
      expect(section.createdAt).toMatch(ISO_UTC_REGEX);
      expect(section.updatedAt).toMatch(ISO_UTC_REGEX);
      expect(section.tasks).toEqual([]);
      expect(section).not.toHaveProperty('created_at');
      expect(section).not.toHaveProperty('updated_at');
    }
  });

  it('GET /api/board sorts active Tasks newest-first and completed Tasks at bottom by completedAt DESC', async () => {
    const urgentId = 1;

    await ctx.pool.execute(
      `INSERT INTO tasks (section_id, title, description, color_label, is_completed, completed_at, created_at)
       VALUES
         (?, 'Older active', NULL, NULL, 0, NULL, '2026-12-16 01:00:00.000'),
         (?, 'Newer active', 'Details', 'blue', 0, NULL, '2026-12-16 02:00:00.000'),
         (?, 'Completed earlier', NULL, 'green', 1, '2026-12-16 03:00:00.000', '2026-12-16 02:30:00.000'),
         (?, 'Completed later', NULL, 'red', 1, '2026-12-16 04:00:00.000', '2026-12-16 00:30:00.000')`,
      [urgentId, urgentId, urgentId, urgentId],
    );

    const res = await request(ctx.app).get('/api/board');
    expect(res.status).toBe(200);

    const urgentSection = res.body.sections[0];
    expect(urgentSection.tasks.map((t: { title: string }) => t.title)).toEqual([
      'Newer active',
      'Older active',
      'Completed later',
      'Completed earlier',
    ]);

    const firstTask = urgentSection.tasks[0];
    expect(firstTask).toMatchObject({
      sectionId: urgentId,
      title: 'Newer active',
      description: 'Details',
      colorLabel: 'blue',
      isCompleted: false,
      completedAt: null,
    });
    expect(firstTask.createdAt).toMatch(ISO_UTC_REGEX);
    expect(firstTask.updatedAt).toMatch(ISO_UTC_REGEX);
  });

  it('GET /api/board returns empty sections array without auto-reseeding when Board is empty', async () => {
    await resetTestDatabase(ctx.pool, { seed: false });

    const res = await request(ctx.app).get('/api/board');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ sections: [] });

    // Confirm a second fetch still does not auto-reseed
    const secondRes = await request(ctx.app).get('/api/board');
    expect(secondRes.status).toBe(200);
    expect(secondRes.body).toEqual({ sections: [] });
  });

  it('returns 400 VALIDATION_ERROR for malformed JSON', async () => {
    const res = await request(ctx.app)
      .post('/api/sections')
      .set('Content-Type', 'application/json')
      .send('{"title": "Unclosed');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON in request body',
      },
    });
  });

  it('returns 404 NOT_FOUND for unknown routes', async () => {
    const res = await request(ctx.app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });
});
