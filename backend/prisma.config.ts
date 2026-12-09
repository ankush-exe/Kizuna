import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databaseUrl, ensureDatabaseDirectory } from './config/databasePath.js';

const backendDirectory = fileURLToPath(new URL('.', import.meta.url));

ensureDatabaseDirectory();

export default defineConfig({
  schema: resolve(backendDirectory, 'prisma/schema.prisma'),
  migrations: {
    path: resolve(backendDirectory, 'prisma/migrations'),
  },
  datasource: {
    url: databaseUrl,
  },
});
