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

export async function pingDatabasePool(pool: Pool): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function verifyDatabaseConnection(targetConnectionString: string): Promise<boolean> {
  const temporaryPool = new Pool({ connectionString: targetConnectionString });
  try {
    return await pingDatabasePool(temporaryPool);
  } finally {
    await temporaryPool.end();
  }
}

export async function checkDatabaseHealth(): Promise<boolean> {
  return pingDatabasePool(databasePool);
}

export async function closeDatabasePool(): Promise<void> {
  await databasePool.end();
}
