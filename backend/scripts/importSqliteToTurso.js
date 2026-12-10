import 'dotenv/config';
import Database from 'better-sqlite3';
import { createClient } from '@libsql/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = resolve(fileURLToPath(new URL('..', import.meta.url)));
const sourcePath = resolve(process.argv[2] ?? resolve(backendDirectory, 'data/kizuna.db'));
const { TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } = process.env;
if (!TURSO_DATABASE_URL || !TURSO_AUTH_TOKEN) {
  throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before importing.');
}

const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
const target = createClient({ url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN });
const schema = readFileSync(resolve(backendDirectory, 'database/schema.sql'), 'utf8');
const tables = ['users', 'internships', 'applications'];
const sameRow = (a, b) => a && b && Object.keys(a).every((key) => a[key] === b[key]);

try {
  for (const statement of schema.split(/;\s*(?=CREATE\b|$)/i).map((part) => part.trim()).filter(Boolean)) {
    await target.execute(statement);
  }

  const records = Object.fromEntries(tables.map((table) => [table, source.prepare(`SELECT * FROM ${table} ORDER BY id`).all()]));
  const tx = await target.transaction('write');
  try {
    for (const table of tables) {
      for (const record of records[table]) {
        const existing = await tx.execute({ sql: `SELECT * FROM ${table} WHERE id = ?`, args: [record.id] });
        if (existing.rows.length && !sameRow(record, existing.rows[0])) {
          throw new Error(`Import conflict: ${table} id ${record.id} exists with different data; no source row was overwritten.`);
        }
        if (table === 'users') {
          const byEmail = await tx.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [record.email] });
          if (byEmail.rows.length && !sameRow(record, byEmail.rows[0])) {
            throw new Error(`Import conflict: email ${record.email} exists under a different row; no source row was overwritten.`);
          }
        }
        if (table === 'applications') {
          const byPair = await tx.execute({
            sql: 'SELECT * FROM applications WHERE student_id = ? AND internship_id = ?',
            args: [record.student_id, record.internship_id],
          });
          if (byPair.rows.length && !sameRow(record, byPair.rows[0])) {
            throw new Error(`Import conflict: application for student ${record.student_id} and internship ${record.internship_id} differs; no source row was overwritten.`);
          }
        }
      }
    }

    for (const table of tables) {
      const recordsForTable = records[table];
      if (!recordsForTable.length) continue;
      const columns = Object.keys(recordsForTable[0]);
      const insert = `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
      for (const record of recordsForTable) {
        await tx.execute({ sql: insert, args: columns.map((column) => record[column]) });
      }
    }
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }

  for (const table of tables) {
    const sourceCount = records[table].length;
    const { rows } = await target.execute(`SELECT COUNT(*) AS count FROM ${table}`);
    console.log(`${table}: imported ${sourceCount} source row(s); target now has ${Number(rows[0].count)} row(s).`);
  }
  console.log(`SQLite import completed from ${sourcePath}. Re-running is safe.`);
} finally {
  source.close();
  target.close();
}
