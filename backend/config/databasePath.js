import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const databaseDirectory = resolve(backendDirectory, 'data');
export const bundledDatabaseFilePath = resolve(databaseDirectory, 'kizuna.db');
export const isVercelRuntime = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
export const databaseFilePath = isVercelRuntime
  ? resolve(tmpdir(), 'kizuna.db')
  : bundledDatabaseFilePath;
export const databaseUrl = pathToFileURL(databaseFilePath).href;

export const ensureDatabaseDirectory = () => {
  if (isVercelRuntime) {
    if (!existsSync(bundledDatabaseFilePath)) {
      throw new Error('The bundled SQLite database backend/data/kizuna.db is missing.');
    }
    mkdirSync(dirname(databaseFilePath), { recursive: true });
    if (!existsSync(databaseFilePath)) copyFileSync(bundledDatabaseFilePath, databaseFilePath);
    return;
  }

  mkdirSync(databaseDirectory, { recursive: true });
};
