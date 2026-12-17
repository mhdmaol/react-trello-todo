import { Router } from 'express';
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { mapTaskRow } from '../db.js';
import { notFoundError, validationError } from '../errors.js';
import type { TaskRow } from '../types.js';
import {
  ensurePlainObject,
  parsePositiveIntId,
  validateBoolean,
  validateColorLabel,
  validateDescription,
  validatePositiveInt,
  validateTitle,
} from '../validation.js';

interface ExistsRow extends RowDataPacket {
  id: number;
}

export function createTasksRouter(pool: Pool): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
    try {
      const body = ensurePlainObject(req.body);
      const sectionId = validatePositiveInt(body.sectionId, 'sectionId');
      const title = validateTitle(body.title, 255);
      const description = validateDescription(body.description);
      const colorLabel = validateColorLabel(body.colorLabel);

      const [sectionRows] = await pool.execute<ExistsRow[]>(
        'SELECT id FROM sections WHERE id = ?',
        [sectionId],
      );
      if (sectionRows.length === 0) {
        throw notFoundError(`Section ${sectionId} not found`);
      }

      const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO tasks (section_id, title, description, color_label, is_completed, completed_at)
         VALUES (?, ?, ?, ?, 0, NULL)`,
        [sectionId, title, description, colorLabel],
      );

      const [taskRows] = await pool.execute<TaskRow[]>(
        `SELECT id, section_id, title, description, color_label, is_completed, completed_at, created_at, updated_at
         FROM tasks
         WHERE id = ?`,
        [result.insertId],
      );

      res.status(201).json({ task: mapTaskRow(taskRows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveIntId(req.params.id);
      const body = ensurePlainObject(req.body);

      const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
      const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');
      const hasColorLabel = Object.prototype.hasOwnProperty.call(body, 'colorLabel');
      const hasSectionId = Object.prototype.hasOwnProperty.call(body, 'sectionId');
      const hasIsCompleted = Object.prototype.hasOwnProperty.call(body, 'isCompleted');

      if (!hasTitle && !hasDescription && !hasColorLabel && !hasSectionId && !hasIsCompleted) {
        throw validationError(
          'At least one updatable field (title, description, colorLabel, sectionId, isCompleted) is required',
        );
      }

      const nextTitle = hasTitle ? validateTitle(body.title, 255) : undefined;
      const nextDescription = hasDescription
        ? validateDescription(body.description)
        : undefined;
      const nextColorLabel = hasColorLabel
        ? validateColorLabel(body.colorLabel)
        : undefined;
      const nextSectionId = hasSectionId
        ? validatePositiveInt(body.sectionId, 'sectionId')
        : undefined;
      const nextIsCompleted = hasIsCompleted
        ? validateBoolean(body.isCompleted, 'isCompleted')
        : undefined;

      const [existingRows] = await pool.execute<TaskRow[]>(
        `SELECT id, section_id, title, description, color_label, is_completed, completed_at, created_at, updated_at
         FROM tasks
         WHERE id = ?`,
        [id],
      );

      if (existingRows.length === 0) {
        throw notFoundError(`Task ${id} not found`);
      }

      const existing = existingRows[0];

      if (nextSectionId !== undefined) {
        const [sectionRows] = await pool.execute<ExistsRow[]>(
          'SELECT id FROM sections WHERE id = ?',
          [nextSectionId],
        );
        if (sectionRows.length === 0) {
          throw notFoundError(`Section ${nextSectionId} not found`);
        }
      }

      const setClauses: string[] = [];
      const params: Array<string | number | null> = [];

      if (nextTitle !== undefined) {
        setClauses.push('title = ?');
        params.push(nextTitle);
      }
      if (hasDescription) {
        setClauses.push('description = ?');
        params.push(nextDescription ?? null);
      }
      if (hasColorLabel) {
        setClauses.push('color_label = ?');
        params.push(nextColorLabel ?? null);
      }
      if (nextSectionId !== undefined) {
        setClauses.push('section_id = ?');
        params.push(nextSectionId);
      }
      if (nextIsCompleted !== undefined) {
        const wasCompleted = Boolean(existing.is_completed);
        if (!wasCompleted && nextIsCompleted) {
          setClauses.push('is_completed = 1', 'completed_at = CURRENT_TIMESTAMP(3)');
        } else if (wasCompleted && !nextIsCompleted) {
          setClauses.push('is_completed = 0', 'completed_at = NULL');
        }
      }

      if (setClauses.length > 0) {
        params.push(id);
        await pool.execute(
          `UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ?`,
          params,
        );
      }

      const [updatedRows] = await pool.execute<TaskRow[]>(
        `SELECT id, section_id, title, description, color_label, is_completed, completed_at, created_at, updated_at
         FROM tasks
         WHERE id = ?`,
        [id],
      );

      res.status(200).json({ task: mapTaskRow(updatedRows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveIntId(req.params.id);

      const [result] = await pool.execute<ResultSetHeader>(
        'DELETE FROM tasks WHERE id = ?',
        [id],
      );

      if (result.affectedRows === 0) {
        throw notFoundError(`Task ${id} not found`);
      }

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
