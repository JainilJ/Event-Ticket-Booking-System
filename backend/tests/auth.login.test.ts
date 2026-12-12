import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { users } from '../src/db/schema';

describe('POST /api/auth/login', () => {
  const app = createApp();

  beforeEach(async () => {
    await database.delete(users);
    await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!'
    });
  });

  it('logs in a valid user and returns 200 with JWT token and public user profile', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'Password123!'
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Regular User',
      email: 'user@example.com',
      role: 'user',
      createdAt: expect.any(String)
    });
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('normalizes email casing and surrounding whitespace on login', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: '  USER@Example.com  ',
      password: 'Password123!'
    });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('user@example.com');
  });

  it('returns 401 with generic error for wrong password', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'WrongPassword123!'
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Invalid email or password'
    });
  });

  it('returns 401 with identical generic error for non-existent email', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'Password123!'
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Invalid email or password'
    });
  });

  it('returns 400 Bad Request for malformed login payload', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'invalid-email',
      password: ''
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: expect.any(String)
    });
  });
});
