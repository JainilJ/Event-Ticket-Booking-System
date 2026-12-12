import { Pool } from 'pg';
import { describe, expect, it } from 'vitest';
import { env } from '../src/config/env';

describe('PostgreSQL environment connectivity', () => {
  it('connects to the configured dev PostgreSQL database without auth failure', async () => {
    const pool = new Pool({ connectionString: env.DATABASE_URL });
    try {
      const result = await pool.query('SELECT 1 AS ok');
      expect(result.rows[0].ok).toBe(1);
    } finally {
      await pool.end();
    }
  });

  it('connects to the configured test PostgreSQL database without auth failure', async () => {
    const pool = new Pool({ connectionString: env.TEST_DATABASE_URL });
    try {
      const result = await pool.query('SELECT 1 AS ok');
      expect(result.rows[0].ok).toBe(1);
    } finally {
      await pool.end();
    }
  });
});
