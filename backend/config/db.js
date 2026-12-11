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

const splitSchemaStatements = (schema) => schema
  .split(/;\s*(?=CREATE\b|$)/i)
  .map((part) => part.trim())
  .filter(Boolean);

async function ensureHiredStatusConstraint(statements) {
  const rows = await prisma.$queryRawUnsafe(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'applications'",
  );
  const tableSql = rows[0]?.sql || '';
  if (!tableSql || tableSql.includes("'hired'")) return;

  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = OFF');
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE applications_migrated (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
        internship_id INTEGER NOT NULL REFERENCES internships(id) ON UPDATE CASCADE ON DELETE RESTRICT,
        cover_letter TEXT NOT NULL,
        resume_url TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'shortlisted', 'hired', 'rejected')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        UNIQUE (student_id, internship_id)
      )
    `);
    await prisma.$executeRawUnsafe(`
      INSERT INTO applications_migrated (id, student_id, internship_id, cover_letter, resume_url, status, created_at, updated_at)
      SELECT id, student_id, internship_id, cover_letter, resume_url, status, created_at, updated_at FROM applications
    `);
    await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS users_restrict_application_delete');
    await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS internships_restrict_application_delete');
    await prisma.$executeRawUnsafe('DROP TABLE applications');
    await prisma.$executeRawUnsafe('ALTER TABLE applications_migrated RENAME TO applications');
    for (const statement of statements) {
      if (/^CREATE\s+(INDEX|TRIGGER)\b/i.test(statement)) {
        await prisma.$executeRawUnsafe(statement);
      }
    }
  } finally {
    await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON');
  }
}

export async function initializeDatabase() {
  if (!initialization) {
    initialization = (async () => {
      await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON');
      const schema = readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8');
      const statements = splitSchemaStatements(schema);
      for (const statement of statements) {
        await prisma.$executeRawUnsafe(statement);
      }
      await ensureHiredStatusConstraint(statements);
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
