import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { events, users } from '../src/db/schema';
import { TokenService } from '../src/services/token.service';

describe('GET /api/events and GET /api/events/search', () => {
  const fixedNow = new Date('2026-12-15T12:00:00.000Z');
  const tokenService = new TokenService();
  const app = createApp({
    tokenService,
    now: () => fixedNow
  });

  let userToken: string;

  beforeEach(async () => {
    await database.delete(events);
    await database.delete(users);

    const userResponse = await request(app).post('/api/auth/register').send({
      name: 'Event Explorer',
      email: 'explorer@example.com',
      password: 'Password123!'
    });
    userToken = userResponse.body.token as string;

    await database.insert(events).values([
      {
        eventCode: 'PAST-01',
        name: 'Past Acoustic Night',
        venue: 'Old Hall',
        category: 'Music & Festivals',
        dateTime: new Date('2026-12-10T18:00:00.000Z'),
        ticketPrice: '45.00',
        seatsAvailable: 50
      },
      {
        eventCode: 'DEL-01',
        name: 'Cancelled Rock Show',
        venue: 'Metropolis Arena',
        category: 'Music & Festivals',
        dateTime: new Date('2026-12-22T18:00:00.000Z'),
        ticketPrice: '70.00',
        seatsAvailable: 100,
        deletedAt: new Date('2026-12-14T10:00:00.000Z')
      },
      {
        eventCode: 'TECH-26',
        name: 'Global Tech Summit 2026',
        venue: 'Austin Center',
        category: 'Conferences',
        dateTime: new Date('2026-12-28T09:00:00.000Z'),
        ticketPrice: '120.00',
        seatsAvailable: 142
      },
      {
        eventCode: 'NEON-26',
        name: 'Neon Waves Music Festival 2026',
        venue: 'Metropolis Arena',
        category: 'Music & Festivals',
        dateTime: new Date('2026-12-20T19:00:00.000Z'),
        ticketPrice: '65.00',
        seatsAvailable: 84
      },
      {
        eventCode: 'BASK-27',
        name: 'Championship Basketball Finals',
        venue: 'Arena One',
        category: 'Sports',
        dateTime: new Date('2027-01-10T20:00:00.000Z'),
        ticketPrice: '95.00',
        seatsAvailable: 14
      }
    ]);
  });

  it('returns 401 when unauthenticated', async () => {
    const listResponse = await request(app).get('/api/events');
    expect(listResponse.status).toBe(401);

    const searchResponse = await request(app).get('/api/events/search?name=neon');
    expect(searchResponse.status).toBe(401);
  });

  it('lists only upcoming non-deleted events sorted ascending by dateTime', async () => {
    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'NEON-26',
      'TECH-26',
      'BASK-27'
    ]);
    expect(response.body.events[0].ticketPrice).toBe(65);
  });

  it('filters upcoming events by name, venue, category, date range, and price range', async () => {
    const byName = await request(app)
      .get('/api/events/search')
      .query({ name: 'tech summit' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'TECH-26'
    ]);

    const byVenue = await request(app)
      .get('/api/events/search')
      .query({ venue: 'arena' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'NEON-26',
      'BASK-27'
    ]);

    const byCategory = await request(app)
      .get('/api/events/search')
      .query({ category: 'sports' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'BASK-27'
    ]);

    const byDateAndPrice = await request(app)
      .get('/api/events/search')
      .query({
        startDate: '2026-12-19T00:00:00.000Z',
        endDate: '2026-12-31T23:59:59.000Z',
        minPrice: '60',
        maxPrice: '100'
      })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDateAndPrice.status).toBe(200);
    expect(
      byDateAndPrice.body.events.map((event: { eventCode: string }) => event.eventCode)
    ).toEqual(['NEON-26']);
  });

  it('returns 400 Bad Request for inverted price or date ranges', async () => {
    const invertedPrice = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '150', maxPrice: '50' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(invertedPrice.status).toBe(400);
    expect(invertedPrice.body).toEqual({
      error: 'Minimum price cannot exceed maximum price'
    });

    const invertedDate = await request(app)
      .get('/api/events/search')
      .query({
        startDate: '2027-01-15T00:00:00.000Z',
        endDate: '2026-12-20T00:00:00.000Z'
      })
      .set('Authorization', `Bearer ${userToken}`);
    expect(invertedDate.status).toBe(400);
    expect(invertedDate.body).toEqual({
      error: 'Start date cannot be after end date'
    });

    const invalidPrice = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 'abc' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(invalidPrice.status).toBe(400);

    const invalidDate = await request(app)
      .get('/api/events/search')
      .query({ startDate: 'not-a-date' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(invalidDate.status).toBe(400);
  });
});
