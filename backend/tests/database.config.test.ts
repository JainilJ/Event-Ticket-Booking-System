import { describe, expect, it } from 'vitest';
import { verifyDatabaseConnection } from '../src/config/database';
import { env } from '../src/config/env';

describe('PostgreSQL environment connectivity', () => {
  it('connects to the configured dev PostgreSQL database without auth failure', async () => {
    const isConnected = await verifyDatabaseConnection(env.DATABASE_URL);
    expect(isConnected).toBe(true);
  });

  it('connects to the configured test PostgreSQL database without auth failure', async () => {
    const isConnected = await verifyDatabaseConnection(env.TEST_DATABASE_URL);
    expect(isConnected).toBe(true);
  });
});
