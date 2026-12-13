import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { events, users } from '../src/db/schema';
import { seedAdminUser } from '../src/db/seed';
import { TokenService } from '../src/services/token.service';

describe('POST /api/events', () => {
  const fixedNow = new Date('2026-12-15T12:00:00.000Z');
  const tokenService = new TokenService();
  const app = createApp({
    tokenService,
    now: () => fixedNow
  });

  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await database.delete(events);
    await database.delete(users);

    const admin = await seedAdminUser(database, {
      name: 'TicketFlow Admin',
      email: 'admin@ticketflow.com',
      password: 'AdminPassword123!'
    });
    adminToken = tokenService.signAccessToken({
      sub: admin.id,
      email: admin.email,
      role: admin.role
    });

    const userResponse = await request(app).post('/api/auth/register').send({
      name: 'Regular Member',
      email: 'member@example.com',
      password: 'Password123!'
    });
    userToken = userResponse.body.token as string;
  });

  const validEventPayload = {
    eventCode: 'NEON-2026',
    name: 'Neon Waves Music Festival 2026',
    venue: 'Metropolis Arena',
    category: 'Music & Festivals',
    dateTime: '2026-12-20T19:00:00.000Z',
    ticketPrice: 65.5,
    seatsAvailable: 250
  };

  it('returns 401 when unauthenticated', async () => {
    const response = await request(app).post('/api/events').send(validEventPayload);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });

  it('returns 403 Forbidden for non-admin users', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(validEventPayload);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Admin access required' });
  });

  it('creates an event and returns 201 for admin users', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validEventPayload);

    expect(response.status).toBe(201);
    expect(response.body.event).toEqual({
      id: expect.any(String),
      eventCode: 'NEON-2026',
      name: 'Neon Waves Music Festival 2026',
      venue: 'Metropolis Arena',
      category: 'Music & Festivals',
      dateTime: '2026-12-20T19:00:00.000Z',
      ticketPrice: 65.5,
      seatsAvailable: 250,
      createdAt: expect.any(String),
      updatedAt: expect.any(String)
    });
  });

  it('returns 409 Conflict when eventCode is already used', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validEventPayload);

    const duplicateResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        name: 'Duplicate Code Event'
      });

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body).toEqual({ error: 'Event code already exists' });
  });

  it('returns 400 when event dateTime is in the past', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        dateTime: '2026-12-14T10:00:00.000Z'
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Event date must be in the future' });
  });

  it('returns 400 for negative price or invalid seat counts', async () => {
    const negativePriceResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        ticketPrice: -10
      });
    expect(negativePriceResponse.status).toBe(400);

    const fractionalSeatsResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        seatsAvailable: 12.5
      });
    expect(fractionalSeatsResponse.status).toBe(400);

    const negativeSeatsResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        seatsAvailable: -5
      });
    expect(negativeSeatsResponse.status).toBe(400);
  });

  it('normalizes eventCode casing and handles concurrent duplicate creation with 409', async () => {
    const normalizedResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        eventCode: '  neon-2026  '
      });

    expect(normalizedResponse.status).toBe(201);
    expect(normalizedResponse.body.event.eventCode).toBe('NEON-2026');

    const [first, second] = await Promise.all([
      request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, eventCode: 'RACE-01' }),
      request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, eventCode: 'race-01' })
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
  });
});
