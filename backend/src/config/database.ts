import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema';
import { env } from './env';

const connectionString =
  env.NODE_ENV === 'test' ? env.TEST_DATABASE_URL : env.DATABASE_URL;

export const databasePool = new Pool({
  connectionString
});

export const database = drizzle(databasePool, { schema });

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await databasePool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabasePool(): Promise<void> {
  await databasePool.end();
}
