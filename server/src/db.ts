import mysql, { type Pool } from 'mysql2/promise';
import type { Section, SectionRow, Task, TaskRow } from './types.js';

export interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export function getDbConfig(databaseOverride?: string): DbConfig {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: databaseOverride ?? process.env.DB_NAME ?? 'personal_todo',
  };
}

export function createPool(config: DbConfig = getDbConfig()): Pool {
  const pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    timezone: 'Z',
    waitForConnections: true,
    connectionLimit: 10,
  });

  // Ensure every pooled connection uses UTC so TIMESTAMP(3) aligns with timezone: 'Z'.
  pool.pool.on('connection', (connection) => {
    connection.query("SET time_zone = '+00:00'");
  });

  return pool;
}

export function toIsoUtc(value: Date): string {
  return value.toISOString();
}

export function mapSectionRow(row: SectionRow): Section {
  return {
    id: row.id,
    title: row.title,
    position: row.position,
    createdAt: toIsoUtc(row.created_at),
    updatedAt: toIsoUtc(row.updated_at),
  };
}

export function mapTaskRow(row: TaskRow): Task {
  return {
    id: row.id,
    sectionId: row.section_id,
    title: row.title,
    description: row.description,
    colorLabel: row.color_label,
    isCompleted: Boolean(row.is_completed),
    completedAt: row.completed_at ? toIsoUtc(row.completed_at) : null,
    createdAt: toIsoUtc(row.created_at),
    updatedAt: toIsoUtc(row.updated_at),
  };
}
