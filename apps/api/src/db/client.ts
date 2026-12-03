import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let dbInstance: DatabaseSync | null = null;

/**
 * Returns the singleton SQLite database connection, creating parent directories if needed.
 */
export function getDb(dbPath?: string): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }
  const targetPath = dbPath ?? path.resolve(process.cwd(), 'data', 'restrobuddy.db');
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }
  dbInstance = new DatabaseSync(targetPath);
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  return dbInstance;
}

/**
 * Resets the singleton connection (used in tests for isolated DB instances).
 */
export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
