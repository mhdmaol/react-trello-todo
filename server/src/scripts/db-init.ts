import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { getDbConfig } from '../db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(__dirname, '../../sql');

function assertValidDatabaseName(name: string): string {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid database name: ${name}`);
  }
  return name;
}

async function main(): Promise<void> {
  const config = getDbConfig();
  const dbName = assertValidDatabaseName(config.database);

  const connection = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await connection.query(`USE \`${dbName}\``);

    const schemaSql = await readFile(path.join(sqlDir, 'schema.sql'), 'utf8');
    await connection.query(schemaSql);

    const seedSql = await readFile(path.join(sqlDir, 'seed.sql'), 'utf8');
    await connection.query(seedSql);

    console.log(`Initialized database "${dbName}" with schema and starter sections.`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
