import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { getDbConfig } from '../db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(__dirname, '../../sql');

async function main(): Promise<void> {
  const config = getDbConfig();

  const connection = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    multipleStatements: true,
  });

  try {
    const seedSql = await readFile(path.join(sqlDir, 'seed.sql'), 'utf8');
    await connection.query(seedSql);
    console.log(`Seeded starter sections in "${config.database}" (if empty).`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Failed to seed database:', err);
  process.exit(1);
});
