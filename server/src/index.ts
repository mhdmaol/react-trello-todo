import 'dotenv/config';
import { createApp } from './app.js';
import { createPool } from './db.js';

const port = Number(process.env.PORT || 3001);
const pool = createPool();
const app = createApp(pool);

const server = app.listen(port, () => {
  console.log(`Personal Todo API listening on http://localhost:${port}`);
});

async function shutdown(): Promise<void> {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
