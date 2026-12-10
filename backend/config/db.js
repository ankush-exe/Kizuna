import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = resolve(backendDirectory, 'data');
const databasePath = resolve(dataDirectory, 'kizuna.db');
const pathFromData = relative(dataDirectory, databasePath);

if (pathFromData.startsWith(`..${sep}`) || pathFromData === '..' || pathFromData === '') {
  throw new Error('Kizuna database path must stay inside backend/data.');
}

let db = null;

try {
  mkdirSync(dataDirectory, { recursive: true });
  db = new Database(databasePath);
  db.pragma('foreign_keys = ON');
  db.exec(readFileSync(resolve(backendDirectory, 'database/schema.sql'), 'utf8'));
} catch (error) {
  db?.close();
  db = null;
  console.error(`Kizuna SQLite database is unavailable: ${error.message}`);
}

export { databasePath, db };
