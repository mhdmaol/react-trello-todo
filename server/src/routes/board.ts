import { Router } from 'express';
import type { Pool } from 'mysql2/promise';
import { mapSectionRow, mapTaskRow } from '../db.js';
import type {
  BoardResponse,
  SectionRow,
  SectionWithTasks,
  TaskRow,
} from '../types.js';

export function createBoardRouter(pool: Pool): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const [sectionRows] = await pool.query<SectionRow[]>(
        `SELECT id, title, position, created_at, updated_at
         FROM sections
         ORDER BY position ASC, id ASC`,
      );

      if (sectionRows.length === 0) {
        const emptyResponse: BoardResponse = { sections: [] };
        res.status(200).json(emptyResponse);
        return;
      }

      const [taskRows] = await pool.query<TaskRow[]>(
        `SELECT id, section_id, title, description, color_label, is_completed, completed_at, created_at, updated_at
         FROM tasks
         ORDER BY
           is_completed ASC,
           CASE WHEN is_completed = 0 THEN created_at ELSE completed_at END DESC,
           id DESC`,
      );

      const tasksBySectionId = new Map<number, SectionWithTasks['tasks']>();
      for (const row of taskRows) {
        const task = mapTaskRow(row);
        const list = tasksBySectionId.get(task.sectionId);
        if (list) {
          list.push(task);
        } else {
          tasksBySectionId.set(task.sectionId, [task]);
        }
      }

      const sections: SectionWithTasks[] = sectionRows.map((row) => ({
        ...mapSectionRow(row),
        tasks: tasksBySectionId.get(row.id) ?? [],
      }));

      const response: BoardResponse = { sections };
      res.status(200).json(response);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
