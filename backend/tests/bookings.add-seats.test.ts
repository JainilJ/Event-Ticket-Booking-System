import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { bookings, events, users } from '../src/db/schema';
import { seedAdminUser } from '../src/db/seed';
import { TokenService } from '../src/services/token.service';

describe('POST /api/events/:id/add-seats', () => {
  let currentNow = new Date('2026-12-15T12:00:00.000Z');
  const tokenService = new TokenService();
  const app = createApp({
    tokenService,
    now: () => currentNow
  });

  let adminToken: string;
  let userToken: string;
  let upcomingEventId: string;

  beforeEach(async () => {
    currentNow = new Date('2026-12-15T12:00:00.000Z');
    await database.delete(bookings);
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

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Standard Member',
      email: 'member@example.com',
      password: 'Password123!'
    });
    userToken = userRes.body.token as string;

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SEATS-2026',
        name: 'Arena Expansion Concert',
        venue: 'Grand Arena',
        category: 'Music & Festivals',
        dateTime: '2026-12-24T20:00:00.000Z',
        ticketPrice: 80,
        seatsAvailable: 20
      });
    upcomingEventId = eventRes.body.event.id as string;
  });

  afterEach(async () => {
    await database.delete(bookings);
    await database.delete(events);
    await database.delete(users);
  });

  it('enforces authentication, admin RBAC, and valid event UUID', async () => {
    const unauth = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .send({ seats: 5 });
    expect(unauth.status).toBe(401);

    const nonAdmin = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 5 });
    expect(nonAdmin.status).toBe(403);

    const invalidUuid = await request(app)
      .post('/api/events/bad-uuid/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(invalidUuid.status).toBe(400);
  });

  it('returns 400 for invalid seat counts and leaves seatsAvailable unchanged', async () => {
    for (const payload of [{ seats: 0 }, { seats: -5 }, { seats: 2.5 }, { seats: '3' }, {}]) {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(res.status).toBe(400);
    }

    const [record] = await database.select().from(events).where(eq(events.id, upcomingEventId));
    expect(record.seatsAvailable).toBe(20);
  });

  it('returns 404 for non-existent or soft-deleted event and 400 for past event', async () => {
    const missing = await request(app)
      .post('/api/events/00000000-0000-4000-8000-000000000999/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(missing.status).toBe(404);

    currentNow = new Date('2026-12-25T00:00:00.000Z');
    const past = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(past.status).toBe(400);

    currentNow = new Date('2026-12-15T12:00:00.000Z');
    await request(app)
      .delete(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const deleted = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(deleted.status).toBe(404);
  });

  it('increments seatsAvailable and returns updated event on 200', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 15 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: upcomingEventId,
      seatsAvailable: 35
    });
  });

  it('preserves exact seat count under concurrent add-seats and interleaved bookings', async () => {
    const addRequests = Array.from({ length: 10 }, () =>
      request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 3 })
    );

    const bookRequests = Array.from({ length: 5 }, () =>
      request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
    );

    const results = await Promise.all([...addRequests, ...bookRequests]);
    const addStatuses = results.slice(0, 10).map((r) => r.status);
    const bookStatuses = results.slice(10).map((r) => r.status);

    expect(addStatuses.every((status) => status === 200)).toBe(true);
    expect(bookStatuses.every((status) => status === 201)).toBe(true);

    // Initial 20 + (10 * 3) - (5 * 2) = 40
    const [record] = await database.select().from(events).where(eq(events.id, upcomingEventId));
    expect(record.seatsAvailable).toBe(40);
  });
});
