import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';

describe('GET /api/health', () => {
  it('returns 200 OK when the database connection is healthy', async () => {
    const checkDatabaseHealth = vi.fn().mockResolvedValue(true);
    const app = createApp({ checkDatabaseHealth });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      database: 'connected',
      timestamp: expect.any(String)
    });
    expect(checkDatabaseHealth).toHaveBeenCalledTimes(1);
  });

  it('returns 503 Service Unavailable when the database connection fails', async () => {
    const checkDatabaseHealth = vi.fn().mockResolvedValue(false);
    const app = createApp({ checkDatabaseHealth });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'error',
      database: 'disconnected',
      timestamp: expect.any(String)
    });
    expect(checkDatabaseHealth).toHaveBeenCalledTimes(1);
  });

  it('returns 404 Not Found for unregistered routes', async () => {
    const checkDatabaseHealth = vi.fn().mockResolvedValue(true);
    const app = createApp({ checkDatabaseHealth });

    const response = await request(app).get('/api/non-existent-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Route not found'
    });
  });
});
