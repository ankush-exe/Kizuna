import { createClient } from '@libsql/client';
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

let client;
let initialization;

function getClient() {
  if (client) return client;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (url && !authToken) throw new Error('TURSO_AUTH_TOKEN must be configured with TURSO_DATABASE_URL.');
  if (!url && process.env.NODE_ENV === 'production') {
    throw new Error('Configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for production.');
  }

  if (!url) mkdirSync(dataDirectory, { recursive: true });
  client = createClient({ url: url || `file:${databasePath}`, authToken });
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
