import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { bookings, events, users } from '../src/db/schema';
import { seedAdminUser } from '../src/db/seed';
import { TokenService } from '../src/services/token.service';

describe('Bookings management, cancellation, and soft-delete auto-cancel', () => {
  let currentNow = new Date('2026-12-15T12:00:00.000Z');
  const tokenService = new TokenService();
  const app = createApp({
    tokenService,
    now: () => currentNow
  });

  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let primaryEventId: string;
  let secondaryEventId: string;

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

    const aliceRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Member',
      email: 'alice@example.com',
      password: 'Password123!'
    });
    aliceToken = aliceRes.body.token as string;

    const bobRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Member',
      email: 'bob@example.com',
      password: 'Password123!'
    });
    bobToken = bobRes.body.token as string;

    const primaryRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'NEON-2026',
        name: 'Neon Waves Music Festival 2026',
        venue: 'Metropolis Arena',
        category: 'Music & Festivals',
        dateTime: '2026-12-20T19:00:00.000Z',
        ticketPrice: 65,
        seatsAvailable: 50
      });
    primaryEventId = primaryRes.body.event.id as string;

    const secondaryRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'TECH-2026',
        name: 'Global Tech Summit 2026',
        venue: 'Austin Center',
        category: 'Conferences',
        dateTime: '2026-12-25T10:00:00.000Z',
        ticketPrice: 120,
        seatsAvailable: 40
      });
    secondaryEventId = secondaryRes.body.event.id as string;
  });

  afterEach(async () => {
    await database.delete(bookings);
    await database.delete(events);
    await database.delete(users);
  });

  describe('GET /api/bookings/me', () => {
    it('returns 401 when unauthenticated', async () => {
      const response = await request(app).get('/api/bookings/me');
      expect(response.status).toBe(401);
    });

    it('returns only the authenticated user bookings newest-first including soft-deleted events', async () => {
      currentNow = new Date('2026-12-15T12:00:00.000Z');
      const firstBook = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      currentNow = new Date('2026-12-15T12:05:00.000Z');
      const secondBook = await request(app)
        .post(`/api/events/${secondaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 3 });

      await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const aliceBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.bookings).toHaveLength(2);
      expect(aliceBookings.body.bookings[0].id).toBe(secondBook.body.booking.id);
      expect(aliceBookings.body.bookings[1].id).toBe(firstBook.body.booking.id);

      expect(aliceBookings.body.bookings[0].event).toMatchObject({
        id: secondaryEventId,
        eventCode: 'TECH-2026',
        name: 'Global Tech Summit 2026',
        deletedAt: null
      });
      expect(aliceBookings.body.bookings[1].event).toMatchObject({
        id: primaryEventId,
        eventCode: 'NEON-2026',
        name: 'Neon Waves Music Festival 2026'
      });
      expect(aliceBookings.body.bookings[1].event.deletedAt).not.toBeNull();
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('returns 401 when unauthenticated, 400 on invalid UUID, and 404 when missing', async () => {
      const unauth = await request(app).post(
        '/api/bookings/00000000-0000-4000-8000-000000000999/cancel'
      );
      expect(unauth.status).toBe(401);

      const badId = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(badId.status).toBe(400);

      const missing = await request(app)
        .post('/api/bookings/00000000-0000-4000-8000-000000000999/cancel')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(missing.status).toBe(404);
    });

    it('returns 403 when another user or admin tries to cancel someone else booking', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as string;

      const bobAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobAttempt.status).toBe(403);

      const adminAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminAttempt.status).toBe(403);
    });

    it('returns 400 when attempting to cancel after event start', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as string;

      currentNow = new Date('2026-12-20T19:00:00.000Z');
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });

    it('cancels booking, restores seats, and rejects double-cancellation with 409', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking).toMatchObject({
        id: bookingId,
        status: 'cancelled'
      });

      const [eventAfterCancel] = await database
        .select()
        .from(events)
        .where(eq(events.id, primaryEventId));
      expect(eventAfterCancel.seatsAvailable).toBe(50);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(409);

      const [eventAfterSecond] = await database
        .select()
        .from(events)
        .where(eq(events.id, primaryEventId));
      expect(eventAfterSecond.seatsAvailable).toBe(50);
    });

    it('handles concurrent cancel requests without restoring seats more than once', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 6 });
      const bookingId = bookRes.body.booking.id as string;

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app)
            .post(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${aliceToken}`)
        )
      );

      expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
      expect(responses.filter((r) => r.status === 409)).toHaveLength(4);

      const [eventRecord] = await database.select().from(events).where(eq(events.id, primaryEventId));
      expect(eventRecord.seatsAvailable).toBe(50);
    });

    it('remains deadlock-free and conserves seats when bookings and cancellations run concurrently', async () => {
      const preBookings = await Promise.all(
        Array.from({ length: 4 }, () =>
          request(app)
            .post(`/api/events/${primaryEventId}/book`)
            .set('Authorization', `Bearer ${aliceToken}`)
            .send({ tickets: 2 })
        )
      );
      const bookingIds = preBookings.map((res) => res.body.booking.id as string);

      // Seats currently: 50 - 8 = 42. Cancel 4x2 (+8) and book 4x3 (-12) concurrently => 38.
      const cancelOps = bookingIds.map((id) =>
        request(app)
          .post(`/api/bookings/${id}/cancel`)
          .set('Authorization', `Bearer ${aliceToken}`)
      );
      const bookOps = Array.from({ length: 4 }, () =>
        request(app)
          .post(`/api/events/${primaryEventId}/book`)
          .set('Authorization', `Bearer ${bobToken}`)
          .send({ tickets: 3 })
      );

      const mixedResults = await Promise.all([...cancelOps, ...bookOps]);
      expect(mixedResults.slice(0, 4).every((r) => r.status === 200)).toBe(true);
      expect(mixedResults.slice(4).every((r) => r.status === 201)).toBe(true);

      const [eventRecord] = await database.select().from(events).where(eq(events.id, primaryEventId));
      expect(eventRecord.seatsAvailable).toBe(38);
    });
  });

  describe('DELETE /api/events/:id booking auto-cancellation', () => {
    it('auto-cancels confirmed bookings when soft-deleting an upcoming event', async () => {
      const aliceBook = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bobBook = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 3 });

      const deleteRes = await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(200);

      const aliceList = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(aliceList.body.bookings[0]).toMatchObject({
        id: aliceBook.body.booking.id,
        status: 'cancelled'
      });
      expect(aliceList.body.bookings[0].event.deletedAt).not.toBeNull();

      const [bobPersisted] = await database
        .select()
        .from(bookings)
        .where(eq(bookings.id, bobBook.body.booking.id));
      expect(bobPersisted.status).toBe('cancelled');
    });

    it('preserves confirmed bookings when soft-deleting a past event', async () => {
      const aliceBook = await request(app)
        .post(`/api/events/${primaryEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      // Advance clock past event start before admin deletes the past event.
      currentNow = new Date('2026-12-21T10:00:00.000Z');
      const deleteRes = await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(200);

      const [persisted] = await database
        .select()
        .from(bookings)
        .where(eq(bookings.id, aliceBook.body.booking.id));
      expect(persisted.status).toBe('confirmed');
    });
  });
});
