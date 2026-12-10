import { createClient } from '@libsql/client';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = resolve(backendDirectory, 'data');
const bundledDatabasePath = resolve(dataDirectory, 'kizuna.db');
const isVercelRuntime = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
const databasePath = isVercelRuntime
  ? resolve(tmpdir(), 'kizuna.db')
  : bundledDatabasePath;
const pathFromData = relative(dataDirectory, bundledDatabasePath);

if (pathFromData.startsWith(`..${sep}`) || pathFromData === '..' || pathFromData === '') {
  throw new Error('Kizuna database path must stay inside backend/data.');
}

let client;
let initialization;

function getClient() {
  if (client) return client;

  if (isVercelRuntime) {
    if (!existsSync(bundledDatabasePath)) {
      throw new Error('The bundled SQLite database backend/data/kizuna.db is missing.');
    }
    if (!existsSync(databasePath)) copyFileSync(bundledDatabasePath, databasePath);
  } else {
    mkdirSync(dataDirectory, { recursive: true });
  }

  client = createClient({ url: `file:${databasePath}` });
  return client;
}

export async function initializeDatabase() {
  if (!initialization) {
    initialization = (async () => {
      const sqlClient = getClient();
      const schema = readFileSync(resolve(backendDirectory, 'database/schema.sql'), 'utf8');
      await sqlClient.execute('PRAGMA foreign_keys = ON');
      await sqlClient.executeMultiple(schema);
      return sqlClient;
    })().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}

const prepare = (sql) => ({
  async get(...args) {
    const result = await (await initializeDatabase()).execute({ sql, args });
    return result.rows[0];
  },
  async all(...args) {
    const result = await (await initializeDatabase()).execute({ sql, args });
    return result.rows;
  },
  async run(...args) {
    const result = await (await initializeDatabase()).execute({ sql, args });
    return { changes: result.rowsAffected, lastInsertRowid: result.lastInsertRowid };
  },
});

export const db = {
  prepare,
  async close() {
    if (client) await client.close();
  },
};

export { databasePath };
