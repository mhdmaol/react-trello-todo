import cors from 'cors';
import express, { type Express } from 'express';
import type { Pool } from 'mysql2/promise';
import { errorHandler, notFoundHandler } from './errors.js';
import { createBoardRouter } from './routes/board.js';
import { createSectionsRouter } from './routes/sections.js';
import { createTasksRouter } from './routes/tasks.js';

export function createApp(pool: Pool): Express {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/board', createBoardRouter(pool));
  app.use('/api/sections', createSectionsRouter(pool));
  app.use('/api/tasks', createTasksRouter(pool));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
