import { eq } from 'drizzle-orm';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { events, users } from '../src/db/schema';
import { seedAdminUser } from '../src/db/seed';
import { TokenService } from '../src/services/token.service';

describe('PUT /api/events/:id and DELETE /api/events/:id', () => {
  const fixedNow = new Date('2026-12-15T12:00:00.000Z');
  const tokenService = new TokenService();
  const app = createApp({
    tokenService,
    now: () => fixedNow
  });

  let adminToken: string;
  let userToken: string;
  let primaryEventId: string;
  let secondaryEventId: string;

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
      name: 'Standard Member',
      email: 'member@example.com',
      password: 'Password123!'
    });
    userToken = userResponse.body.token as string;

    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'NEON-2026',
        name: 'Neon Waves Music Festival 2026',
        venue: 'Metropolis Arena',
        category: 'Music & Festivals',
        dateTime: '2026-12-20T19:00:00.000Z',
        ticketPrice: 65,
        seatsAvailable: 200
      });
    primaryEventId = first.body.event.id as string;

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'TECH-2026',
        name: 'Global Tech Summit 2026',
        venue: 'Austin Center',
        category: 'Conferences',
        dateTime: '2026-12-28T09:00:00.000Z',
        ticketPrice: 120,
        seatsAvailable: 142
      });
    secondaryEventId = second.body.event.id as string;
  });

  describe('PUT /api/events/:id', () => {
    it('enforces authentication and admin RBAC', async () => {
      const unauthResponse = await request(app)
        .put(`/api/events/${primaryEventId}`)
        .send({ name: 'Updated Name' });
      expect(unauthResponse.status).toBe(401);

      const userResponse = await request(app)
        .put(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated Name' });
      expect(userResponse.status).toBe(403);
    });

    it('updates event fields partially and allows keeping the same eventCode', async () => {
      const response = await request(app)
        .put(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'neon-2026',
          name: 'Neon Waves Deluxe Edition',
          ticketPrice: 79.99,
          seatsAvailable: 180
        });

      expect(response.status).toBe(200);
      expect(response.body.event).toMatchObject({
        id: primaryEventId,
        eventCode: 'NEON-2026',
        name: 'Neon Waves Deluxe Edition',
        venue: 'Metropolis Arena',
        ticketPrice: 79.99,
        seatsAvailable: 180
      });
    });

    it('returns 409 Conflict when updating eventCode to another existing event code', async () => {
      const response = await request(app)
        .put(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'TECH-2026' });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ error: 'Event code already exists' });
    });

    it('returns 400 when updating to a past dateTime or empty payload', async () => {
      const pastDateResponse = await request(app)
        .put(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: '2026-12-10T10:00:00.000Z' });
      expect(pastDateResponse.status).toBe(400);
      expect(pastDateResponse.body).toEqual({ error: 'Event date must be in the future' });

      const emptyBodyResponse = await request(app)
        .put(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});
      expect(emptyBodyResponse.status).toBe(400);
    });

    it('returns 404 Not Found for missing or soft-deleted events', async () => {
      const missingResponse = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000099')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });
      expect(missingResponse.status).toBe(404);

      await request(app)
        .delete(`/api/events/${secondaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const deletedResponse = await request(app)
        .put(`/api/events/${secondaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Revive Attempt' });
      expect(deletedResponse.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('enforces authentication and admin RBAC', async () => {
      const unauthResponse = await request(app).delete(`/api/events/${primaryEventId}`);
      expect(unauthResponse.status).toBe(401);

      const userResponse = await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userResponse.status).toBe(403);
    });

    it('soft-deletes an event, retains DB row with deletedAt, and hides it from listings', async () => {
      const deleteResponse = await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body).toEqual({
        message: 'Event deleted successfully',
        eventId: primaryEventId
      });

      const [dbRow] = await database
        .select()
        .from(events)
        .where(eq(events.id, primaryEventId));
      expect(dbRow).toBeDefined();
      expect(dbRow.deletedAt).not.toBeNull();

      const listResponse = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listResponse.body.events.map((event: { id: string }) => event.id)).toEqual([
        secondaryEventId
      ]);
    });

    it('returns 404 when deleting a non-existent or already soft-deleted event', async () => {
      const missingResponse = await request(app)
        .delete('/api/events/00000000-0000-4000-8000-000000000099')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingResponse.status).toBe(404);

      await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const secondDeleteResponse = await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondDeleteResponse.status).toBe(404);
    });

    it('rejects malformed UUID identifiers with 400 and preserves global eventCode uniqueness after soft delete', async () => {
      const invalidPutResponse = await request(app)
        .put('/api/events/not-a-valid-uuid')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Bad ID' });
      expect(invalidPutResponse.status).toBe(400);

      const invalidDeleteResponse = await request(app)
        .delete('/api/events/not-a-valid-uuid')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(invalidDeleteResponse.status).toBe(400);

      await request(app)
        .delete(`/api/events/${primaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const reuseCodeResponse = await request(app)
        .put(`/api/events/${secondaryEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'NEON-2026' });
      expect(reuseCodeResponse.status).toBe(409);
    });
  });
});
