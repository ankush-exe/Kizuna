import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const databaseDirectory = resolve(backendDirectory, 'data');
export const bundledDatabaseFilePath = resolve(databaseDirectory, 'kizuna.db');
export const isProductionDatabase = process.env.NODE_ENV === 'production'
  || process.env.VERCEL === '1'
  || Boolean(process.env.VERCEL_ENV);
export const databaseFilePath = bundledDatabaseFilePath;
export const databaseUrl = pathToFileURL(databaseFilePath).href;

export const ensureDatabaseDirectory = () => {
  mkdirSync(databaseDirectory, { recursive: true });
};
