import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Express } from 'express';
import mysql, { type Pool } from 'mysql2/promise';
import { createApp } from '../src/app.js';
import { createPool, getDbConfig } from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(__dirname, '../sql');

export interface TestContext {
  pool: Pool;
  app: Express;
}

function getTestDbName(): string {
  const name = process.env.DB_TEST_NAME || 'personal_todo_test';
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid test database name: ${name}`);
  }
  return name;
}

export async function setupTestContext(): Promise<TestContext> {
  const testDbName = getTestDbName();
  const baseConfig = getDbConfig(testDbName);

  const adminConnection = await mysql.createConnection({
    host: baseConfig.host,
    port: baseConfig.port,
    user: baseConfig.user,
    password: baseConfig.password,
    multipleStatements: true,
  });

  try {
    await adminConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${testDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await adminConnection.query(`USE \`${testDbName}\``);
    await adminConnection.query('DROP TABLE IF EXISTS tasks; DROP TABLE IF EXISTS sections;');
    const schemaSql = await readFile(path.join(sqlDir, 'schema.sql'), 'utf8');
    await adminConnection.query(schemaSql);
  } finally {
    await adminConnection.end();
  }

  const pool = createPool(baseConfig);
  const app = createApp(pool);
  return { pool, app };
}

export async function resetTestDatabase(
  pool: Pool,
  options: { seed?: boolean } = {},
): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    await connection.query('TRUNCATE TABLE tasks');
    await connection.query('TRUNCATE TABLE sections');
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');

    if (options.seed) {
      const seedSql = await readFile(path.join(sqlDir, 'seed.sql'), 'utf8');
      await connection.query(seedSql);
    }
  } finally {
    connection.release();
  }
}

export async function teardownTestContext(ctx: TestContext | undefined): Promise<void> {
  if (ctx) {
    await ctx.pool.end();
  }
}
