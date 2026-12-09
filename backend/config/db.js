import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';
import { databaseUrl, ensureDatabaseDirectory } from './databasePath.js';

// Keep the SQLite database in this project directory; no external URL is accepted.
ensureDatabaseDirectory();

const adapter = new PrismaBetterSqlite3({ url: databaseUrl });

export const prisma = new PrismaClient({ adapter });
