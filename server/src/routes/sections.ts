import { Router } from 'express';
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { mapSectionRow } from '../db.js';
import { notFoundError, validationError } from '../errors.js';
import type { SectionRow, SectionWithTasks } from '../types.js';
import {
  ensurePlainObject,
  parsePositiveIntId,
  validateSectionIdArray,
  validateTitle,
} from '../validation.js';

interface NextPositionRow extends RowDataPacket {
  next_position: number;
}

interface IdRow extends RowDataPacket {
  id: number;
}

export function createSectionsRouter(pool: Pool): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
    try {
      const body = ensurePlainObject(req.body);
      const title = validateTitle(body.title, 100);

      const [posRows] = await pool.query<NextPositionRow[]>(
        'SELECT COALESCE(MAX(position), -1) + 1 AS next_position FROM sections',
      );
      const nextPosition = Number(posRows[0]?.next_position ?? 0);

      const [result] = await pool.execute<ResultSetHeader>(
        'INSERT INTO sections (title, position) VALUES (?, ?)',
        [title, nextPosition],
      );

      const [rows] = await pool.execute<SectionRow[]>(
        `SELECT id, title, position, created_at, updated_at
         FROM sections
         WHERE id = ?`,
        [result.insertId],
      );

      const section: SectionWithTasks = {
        ...mapSectionRow(rows[0]),
        tasks: [],
      };

      res.status(201).json({ section });
    } catch (err) {
      next(err);
    }
  });

  router.put('/reorder', async (req, res, next) => {
    const connection = await pool.getConnection();
    let inTransaction = false;

    try {
      const body = ensurePlainObject(req.body);
      const sectionIds = validateSectionIdArray(body.sectionIds);

      await connection.beginTransaction();
      inTransaction = true;

      const [existingRows] = await connection.query<IdRow[]>(
        'SELECT id FROM sections FOR UPDATE',
      );
      const existingIds = new Set(existingRows.map((row) => row.id));

      if (sectionIds.length !== existingIds.size) {
        throw validationError(
          'sectionIds must include every existing Section ID exactly once',
          {
            sectionIds: 'Must contain every existing Section ID exactly once',
          },
        );
      }

      for (const id of sectionIds) {
        if (!existingIds.has(id)) {
          throw validationError(
            `sectionIds contains unknown Section ID: ${id}`,
            {
              sectionIds: `Unknown Section ID: ${id}`,
            },
          );
        }
      }

      for (let position = 0; position < sectionIds.length; position += 1) {
        await connection.execute(
          'UPDATE sections SET position = ? WHERE id = ?',
          [position, sectionIds[position]],
        );
      }

      const [updatedRows] = await connection.query<SectionRow[]>(
        `SELECT id, title, position, created_at, updated_at
         FROM sections
         ORDER BY position ASC, id ASC`,
      );

      await connection.commit();
      inTransaction = false;

      res.status(200).json({
        sections: updatedRows.map(mapSectionRow),
      });
    } catch (err) {
      if (inTransaction) {
        await connection.rollback();
      }
      next(err);
    } finally {
      connection.release();
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveIntId(req.params.id);
      const body = ensurePlainObject(req.body);
      const title = validateTitle(body.title, 100);

      const [result] = await pool.execute<ResultSetHeader>(
        'UPDATE sections SET title = ? WHERE id = ?',
        [title, id],
      );

      if (result.affectedRows === 0) {
        throw notFoundError(`Section ${id} not found`);
      }

      const [rows] = await pool.execute<SectionRow[]>(
        `SELECT id, title, position, created_at, updated_at
         FROM sections
         WHERE id = ?`,
        [id],
      );

      res.status(200).json({ section: mapSectionRow(rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveIntId(req.params.id);

      const [result] = await pool.execute<ResultSetHeader>(
        'DELETE FROM sections WHERE id = ?',
        [id],
      );

      if (result.affectedRows === 0) {
        throw notFoundError(`Section ${id} not found`);
      }

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
