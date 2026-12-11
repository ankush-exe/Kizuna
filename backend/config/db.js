import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from '@prisma/client';
import { fetch as libsqlFetch } from '@libsql/isomorphic-fetch';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { databaseUrl, ensureDatabaseDirectory, isProductionDatabase } from './databasePath.js';

ensureDatabaseDirectory();

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;
if (isProductionDatabase && (!tursoUrl || !tursoToken)) {
  throw new Error('Production requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.');
}

const sensitiveField = /authorization|auth.?token|token|jwt|password|secret|credential|cookie|headers?|connection.?string|database.?url|params?|arguments?|bind.?values/i;
const diagnosticSecrets = [
  ...Object.entries(process.env)
    .filter(([name]) => sensitiveField.test(name))
    .map(([, value]) => value),
].filter(Boolean);

const sanitizeText = (value) => {
  let text = String(value);
  for (const secret of diagnosticSecrets) text = text.split(secret).join('[REDACTED]');
  return text
    .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[JWT REDACTED]')
    .replace(/\b(?:libsql|https?|file):\/\/[^\s"'<>]+/gi, '[CONNECTION URL REDACTED]')
    .replace(/((?:authorization|auth.?token|token|password|secret|credential)\s*[:=]\s*)[^\s,;}]+/gi, '$1[REDACTED]')
    .slice(0, 4000);
};

const sanitizeDiagnosticValue = (value, key = '', seen = new WeakSet(), depth = 0) => {
  if (sensitiveField.test(key)) return '[REDACTED]';
  if (value === null || value === undefined || typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'string') return sanitizeText(value);
  if (typeof value !== 'object') return `[${typeof value}]`;
  if (depth >= 6) return '[DEPTH LIMITED]';
  if (seen.has(value)) return '[CIRCULAR]';
  seen.add(value);

  const fields = value instanceof Error
    ? {
      name: value.name,
      code: value.code,
      status: value.status ?? value.statusCode ?? value.httpStatus,
      rawCode: value.rawCode,
      message: value.message,
      cause: value.cause,
      meta: value.meta,
      originalCode: value.originalCode,
      originalMessage: value.originalMessage,
      databaseStage: value.databaseStage,
    }
    : value;
  if (Array.isArray(fields)) return fields.slice(0, 20).map((item) => sanitizeDiagnosticValue(item, key, seen, depth + 1));

  const result = {};
  for (const [field, item] of Object.entries(fields).slice(0, 40)) {
    if (field === 'stack' || field === 'request' || field === 'headers') {
      result[field] = '[REDACTED]';
    } else {
      result[field] = sanitizeDiagnosticValue(item, field, seen, depth + 1);
    }
  }
  return result;
};

const diagnosticFetch = async (...args) => {
  const response = await libsqlFetch(...args);
  if (!response.ok) {
    let responseBody = '[response body unavailable]';
    try {
      const rawBody = await response.clone().text();
      try {
        responseBody = sanitizeDiagnosticValue(JSON.parse(rawBody));
      } catch {
        responseBody = sanitizeText(rawBody);
      }
    } catch {
      // The original response remains available to the libSQL client.
    }
    console.error('[turso-http-diagnostic]', {
      httpStatus: response.status,
      responseBody,
    });
  }
  return response;
};

const findHttpStatus = (value, seen = new WeakSet(), depth = 0) => {
  if (typeof value === 'string') {
    return Number(value.match(/HTTP\s+status\s+(\d{3})/i)?.[1]);
  }
  if (!value || typeof value !== 'object' || depth > 6 || seen.has(value)) return undefined;
  seen.add(value);
  for (const [key, item] of Object.entries(value)) {
    if (/^(status|statusCode|httpStatus|http_status)$/i.test(key) && Number.isInteger(item)) return item;
  }
  for (const item of Object.values(value)) {
    const status = findHttpStatus(item, seen, depth + 1);
    if (status) return status;
  }
  return undefined;
};

export function logDatabaseDiagnostic(error, { diagnosticId = randomUUID(), stage = 'database-query' } = {}) {
  const adapterError = error?.meta?.driverAdapterError;
  console.error('[database-diagnostic]', {
    diagnosticId,
    stage: error?.databaseStage ?? stage,
    productionCredentialShape: {
      urlPresent: Boolean(tursoUrl),
      tokenPresent: Boolean(tursoToken),
      urlEdgeWhitespace: Boolean(tursoUrl && tursoUrl !== tursoUrl.trim()),
      tokenEdgeWhitespace: Boolean(tursoToken && tursoToken !== tursoToken.trim()),
      urlQuoteWrapped: Boolean(tursoUrl && /^(".*"|'.*')$/.test(tursoUrl)),
      tokenQuoteWrapped: Boolean(tursoToken && /^(".*"|'.*')$/.test(tursoToken)),
      urlProtocol: (() => { try { return new URL(tursoUrl).protocol; } catch { return 'invalid'; } })(),
    },
    prismaCode: error?.code,
    prismaMessage: sanitizeText(error?.message ?? 'Unknown database error'),
    prismaMeta: sanitizeDiagnosticValue(error?.meta),
    underlyingHttpStatus: findHttpStatus(error) ?? findHttpStatus(adapterError),
    tursoResponse: sanitizeDiagnosticValue(adapterError?.cause ?? error?.cause),
  });
  return diagnosticId;
}

const adapter = isProductionDatabase
  ? new PrismaLibSql({ url: tursoUrl, authToken: tursoToken, fetch: diagnosticFetch })
  : new PrismaBetterSqlite3({ url: databaseUrl });
export const databaseTarget = isProductionDatabase ? 'turso' : 'sqlite';
export const prisma = new PrismaClient({ adapter });

let initialization;

const executeInitializationStatement = async (stage, sql) => {
  try {
    await prisma.$executeRawUnsafe(sql);
  } catch (error) {
    error.databaseStage = stage;
    throw error;
  }
};

export async function initializeDatabase() {
  if (!initialization) {
    initialization = (async () => {
      await executeInitializationStatement('foreign-keys-pragma', 'PRAGMA foreign_keys = ON');
      const schema = readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8');
      for (const statement of schema.split(/;\s*(?=CREATE\b|$)/i).map((part) => part.trim()).filter(Boolean)) {
        const label = statement.match(/^CREATE\s+(?:TABLE|INDEX|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)/i)?.[1] ?? 'schema-statement';
        await executeInitializationStatement(`schema:${label}`, statement);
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
