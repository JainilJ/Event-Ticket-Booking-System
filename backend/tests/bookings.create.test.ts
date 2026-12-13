import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { bookings, events, users } from '../src/db/schema';
import { seedAdminUser } from '../src/db/seed';
import { TokenService } from '../src/services/token.service';

describe('POST /api/events/:id/book', () => {
  let currentNow = new Date('2026-12-15T12:00:00.000Z');
  const tokenService = new TokenService();
  const app = createApp({
    tokenService,
    now: () => currentNow
  });

  let adminToken: string;
  let userToken: string;
  let secondUserToken: string;
  let upcomingEventId: string;
  let secondUpcomingEventId: string;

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

    const firstUserRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Member',
      email: 'alice@example.com',
      password: 'Password123!'
    });
    userToken = firstUserRes.body.token as string;

    const secondUserRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Member',
      email: 'bob@example.com',
      password: 'Password123!'
    });
    secondUserToken = secondUserRes.body.token as string;

    const primaryEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'NEON-2026',
        name: 'Neon Waves Music Festival 2026',
        venue: 'Metropolis Arena',
        category: 'Music & Festivals',
        dateTime: '2026-12-20T19:00:00.000Z',
        ticketPrice: 49.99,
        seatsAvailable: 10
      });
    upcomingEventId = primaryEventRes.body.event.id as string;

    const secondaryEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'TECH-2026',
        name: 'Global Tech Summit 2026',
        venue: 'Austin Center',
        category: 'Conferences',
        dateTime: '2026-12-25T10:00:00.000Z',
        ticketPrice: 120.5,
        seatsAvailable: 20
      });
    secondUpcomingEventId = secondaryEventRes.body.event.id as string;
  });

  afterEach(async () => {
    await database.delete(bookings);
    await database.delete(events);
    await database.delete(users);
  });

  it('returns 401 when unauthenticated and 400 on invalid event UUID', async () => {
    const unauth = await request(app).post(`/api/events/${upcomingEventId}/book`).send({ tickets: 1 });
    expect(unauth.status).toBe(401);

    const invalidUuid = await request(app)
      .post('/api/events/not-a-uuid/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(invalidUuid.status).toBe(400);
  });

  it('returns 400 on invalid ticket counts and leaves seatsAvailable untouched', async () => {
    for (const payload of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, { tickets: '2' }, {}]) {
      const response = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(response.status).toBe(400);
    }

    const [eventRecord] = await database.select().from(events).where(eq(events.id, upcomingEventId));
    expect(eventRecord.seatsAvailable).toBe(10);
  });

  it('returns 404 for non-existent or soft-deleted event', async () => {
    const missing = await request(app)
      .post('/api/events/00000000-0000-4000-8000-000000000999/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(missing.status).toBe(404);

    await request(app)
      .delete(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const deleted = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(deleted.status).toBe(404);
  });

  it('returns 400 when attempting to book a past event', async () => {
    currentNow = new Date('2026-12-21T00:00:00.000Z');

    const response = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/past/i);
  });

  it('returns 409 when requested tickets exceed seatsAvailable without altering seats', async () => {
    const response = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 11 });

    expect(response.status).toBe(409);
    const [eventRecord] = await database.select().from(events).where(eq(events.id, upcomingEventId));
    expect(eventRecord.seatsAvailable).toBe(10);
  });

  it('creates booking, decrements seats, and snapshots totalPrice against future price edits', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking).toMatchObject({
      eventId: upcomingEventId,
      tickets: 3,
      totalPrice: 149.97,
      status: 'confirmed'
    });

    const [eventAfterBook] = await database
      .select()
      .from(events)
      .where(eq(events.id, upcomingEventId));
    expect(eventAfterBook.seatsAvailable).toBe(7);

    // Update event ticket price afterward and confirm snapshotted booking totalPrice is unchanged.
    await request(app)
      .put(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 99 });

    const [persistedBooking] = await database
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookRes.body.booking.id));
    expect(Number(persistedBooking.totalPrice)).toBe(149.97);
  });

  it('prevents overselling under concurrent bookings via pessimistic locking', async () => {
    const limitedEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIMITED-5',
        name: 'Intimate Acoustic Session',
        venue: 'Blue Note Club',
        category: 'Music & Festivals',
        dateTime: '2026-12-22T20:00:00.000Z',
        ticketPrice: 75,
        seatsAvailable: 5
      });
    const limitedEventId = limitedEventRes.body.event.id as string;

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/events/${limitedEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 1 })
      )
    );

    const created = responses.filter((res) => res.status === 201);
    const rejected = responses.filter((res) => res.status === 409);

    expect(created).toHaveLength(5);
    expect(rejected).toHaveLength(5);

    const [eventRecord] = await database.select().from(events).where(eq(events.id, limitedEventId));
    expect(eventRecord.seatsAvailable).toBe(0);

    const persistedBookings = await database
      .select()
      .from(bookings)
      .where(eq(bookings.eventId, limitedEventId));
    expect(persistedBookings).toHaveLength(5);
  });

  it('supports sequential and concurrent Idempotency-Key replays without double-booking', async () => {
    const idempotencyKey = 'req-neon-booking-001';

    const first = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ tickets: 2 });

    expect(first.status).toBe(201);
    expect(first.headers['x-idempotent-replay']).toBeUndefined();

    const replay = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ tickets: 2 });

    expect(replay.status).toBe(200);
    expect(replay.headers['x-idempotent-replay']).toBe('true');
    expect(replay.body.booking.id).toBe(first.body.booking.id);

    const [eventAfterSeq] = await database
      .select()
      .from(events)
      .where(eq(events.id, upcomingEventId));
    expect(eventAfterSeq.seatsAvailable).toBe(8);

    const concurrentKey = 'req-neon-concurrent-002';
    const concurrentResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .set('Idempotency-Key', concurrentKey)
          .send({ tickets: 3 })
      )
    );

    const statuses = concurrentResponses.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 200)).toHaveLength(4);
    const uniqueBookingIds = new Set(concurrentResponses.map((r) => r.body.booking.id));
    expect(uniqueBookingIds.size).toBe(1);

    const [eventAfterConcurrent] = await database
      .select()
      .from(events)
      .where(eq(events.id, upcomingEventId));
    expect(eventAfterConcurrent.seatsAvailable).toBe(5);
  });

  it('rejects Idempotency-Key reuse with mismatched parameters, isolates by user, and validates header format', async () => {
    const sharedKey = 'shared-key-123';

    const initial = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', sharedKey)
      .send({ tickets: 2 });
    expect(initial.status).toBe(201);

    const diffTickets = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', sharedKey)
      .send({ tickets: 4 });
    expect(diffTickets.status).toBe(409);

    const diffEvent = await request(app)
      .post(`/api/events/${secondUpcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', sharedKey)
      .send({ tickets: 2 });
    expect(diffEvent.status).toBe(409);

    // Different user using the same Idempotency-Key succeeds independently.
    const otherUserBooking = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .set('Idempotency-Key', sharedKey)
      .send({ tickets: 1 });
    expect(otherUserBooking.status).toBe(201);
    expect(otherUserBooking.body.booking.id).not.toBe(initial.body.booking.id);

    const emptyKey = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', '   ')
      .send({ tickets: 1 });
    expect(emptyKey.status).toBe(400);

    const longKey = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', 'x'.repeat(129))
      .send({ tickets: 1 });
    expect(longKey.status).toBe(400);
  });
});
