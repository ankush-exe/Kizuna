import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { databaseUrl, ensureDatabaseDirectory, isProductionDatabase } from './databasePath.js';

ensureDatabaseDirectory();

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;
if (isProductionDatabase && (!tursoUrl || !tursoToken)) {
  throw new Error('Production requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.');
}

export function logDatabaseDiagnostic(error, { diagnosticId = randomUUID(), stage = 'database-query' } = {}) {
  console.error('[database]', {
    diagnosticId,
    stage,
    code: typeof error?.code === 'string' ? error.code : undefined,
  });
  return diagnosticId;
}

const adapter = isProductionDatabase
  ? new PrismaLibSql({ url: tursoUrl, authToken: tursoToken })
  : new PrismaBetterSqlite3({ url: databaseUrl });
export const databaseTarget = isProductionDatabase ? 'turso' : 'sqlite';
export const prisma = new PrismaClient({ adapter });

let initialization;

export async function initializeDatabase() {
  if (!initialization) {
    initialization = (async () => {
      await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON');
      const schema = readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8');
      for (const statement of schema.split(/;\s*(?=CREATE\b|$)/i).map((part) => part.trim()).filter(Boolean)) {
        await prisma.$executeRawUnsafe(statement);
      }
      return prisma;
    })().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}

const normalizeSqliteError = (error) => {
  const detail = `${error.message ?? ''} ${JSON.stringify(error.meta ?? {})}`;
  const code = /UNIQUE constraint failed/i.test(detail)
    ? 'SQLITE_CONSTRAINT_UNIQUE'
    : /FOREIGN KEY constraint failed/i.test(detail)
      ? 'SQLITE_CONSTRAINT_FOREIGNKEY'
      : undefined;
  if (!code) return error;

  const normalized = new Error(error.message, { cause: error });
  normalized.code = code;
  return normalized;
};

const normalizeRows = (rows) => rows.map((row) => Object.fromEntries(
  Object.entries(row).map(([key, value]) => [key, typeof value === 'bigint' ? Number(value) : value]),
));

const prepare = (sql) => ({
  async get(...args) {
    const rows = normalizeRows(await (await initializeDatabase()).$queryRawUnsafe(sql, ...args));
    return rows[0];
  },
  async all(...args) {
    return normalizeRows(await (await initializeDatabase()).$queryRawUnsafe(sql, ...args));
  },
  async run(...args) {
    const statement = sql.trim().replace(/;$/, '');
    try {
      const rows = normalizeRows(await (await initializeDatabase())
        .$queryRawUnsafe(`${statement} RETURNING rowid AS __lastInsertRowid`, ...args));
      return {
        changes: rows.length,
        lastInsertRowid: rows[0]?.__lastInsertRowid === undefined
          ? undefined
          : Number(rows[0].__lastInsertRowid),
      };
    } catch (error) {
      throw normalizeSqliteError(error);
    }
  },
});

export const db = {
  prepare,
  async close() {
    await prisma.$disconnect();
  },
};

export { databaseUrl as databasePath };
