import { eq } from 'drizzle-orm';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { users } from '../src/db/schema';

describe('POST /api/auth/register', () => {
  const app = createApp();

  beforeEach(async () => {
    await database.delete(users);
  });

  it('registers a new user with hashed password and returns 201 with token', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123!'
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'user',
      createdAt: expect.any(String)
    });
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.user.passwordHash).toBeUndefined();

    const [savedUser] = await database
      .select()
      .from(users)
      .where(eq(users.email, 'alice@example.com'));

    expect(savedUser).toBeDefined();
    expect(savedUser.passwordHash).not.toBe('Password123!');
    expect(savedUser.passwordHash.startsWith('$2')).toBe(true);
  });

  it('ignores client-supplied role and enforces standard user role', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Escalation Attempt',
      email: 'attacker@example.com',
      password: 'Password123!',
      role: 'admin'
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
  });

  it('returns 409 Conflict when email is already registered', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123!'
    });

    const duplicateResponse = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice@example.com',
      password: 'AnotherPassword123!'
    });

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body).toEqual({
      error: 'Email is already registered'
    });
  });

  it('returns 400 Bad Request for invalid registration fields', async () => {
    const invalidNameResponse = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'alice@example.com',
      password: 'Password123!'
    });
    expect(invalidNameResponse.status).toBe(400);
    expect(invalidNameResponse.body).toEqual({
      error: expect.any(String)
    });

    const invalidEmailResponse = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'not-an-email',
      password: 'Password123!'
    });
    expect(invalidEmailResponse.status).toBe(400);
    expect(invalidEmailResponse.body).toEqual({
      error: expect.any(String)
    });

    const shortPasswordResponse = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'short'
    });
    expect(shortPasswordResponse.status).toBe(400);
    expect(shortPasswordResponse.body).toEqual({
      error: expect.any(String)
    });

    const whitespaceNameResponse = await request(app).post('/api/auth/register').send({
      name: '   ',
      email: 'alice@example.com',
      password: 'Password123!'
    });
    expect(whitespaceNameResponse.status).toBe(400);

    const overlyLongPasswordResponse = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'a'.repeat(73)
    });
    expect(overlyLongPasswordResponse.status).toBe(400);
  });

  it('normalizes email casing and whitespace and rejects case-insensitive duplicates', async () => {
    const firstResponse = await request(app).post('/api/auth/register').send({
      name: '  Alice Johnson  ',
      email: '  Alice@Example.COM ',
      password: 'Password123!'
    });

    expect(firstResponse.status).toBe(201);
    expect(firstResponse.body.user.name).toBe('Alice Johnson');
    expect(firstResponse.body.user.email).toBe('alice@example.com');

    const duplicateCaseResponse = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@example.com',
      password: 'Password123!'
    });

    expect(duplicateCaseResponse.status).toBe(409);
    expect(duplicateCaseResponse.body).toEqual({
      error: 'Email is already registered'
    });
  });

  it('handles concurrent duplicate registrations gracefully with 409 instead of 500', async () => {
    const [first, second] = await Promise.all([
      request(app).post('/api/auth/register').send({
        name: 'Race One',
        email: 'race@example.com',
        password: 'Password123!'
      }),
      request(app).post('/api/auth/register').send({
        name: 'Race Two',
        email: 'race@example.com',
        password: 'Password123!'
      })
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 409]);
  });
});
