import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { database } from '../src/config/database';
import { env } from '../src/config/env';
import { users } from '../src/db/schema';
import { createAuthenticateMiddleware, requireAdmin } from '../src/middleware/auth.middleware';
import { errorHandler } from '../src/middleware/errorHandler';
import { TokenService } from '../src/services/token.service';

describe('JWT Authentication & Admin RBAC Middleware', () => {
  const app = createApp();
  const tokenService = new TokenService();

  beforeEach(async () => {
    await database.delete(users);
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: 'Authentication required'
      });
    });

    it('returns 401 when Authorization header does not use Bearer scheme', async () => {
      const basicResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Basic dXNlcjpwYXNz');

      expect(basicResponse.status).toBe(401);
      expect(basicResponse.body).toEqual({
        error: 'Authentication required'
      });

      const emptyBearerResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer ');

      expect(emptyBearerResponse.status).toBe(401);
      expect(emptyBearerResponse.body).toEqual({
        error: 'Authentication required'
      });
    });

    it('returns 401 for tampered or expired JWT tokens', async () => {
      const tamperedResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(tamperedResponse.status).toBe(401);
      expect(tamperedResponse.body).toEqual({
        error: 'Invalid or expired token'
      });

      const expiredTokenService = new TokenService(env.JWT_SECRET, '-1s');
      const expiredToken = expiredTokenService.signAccessToken({
        sub: '00000000-0000-0000-0000-000000000001',
        email: 'expired@example.com',
        role: 'user'
      });

      const expiredResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(expiredResponse.status).toBe(401);
      expect(expiredResponse.body).toEqual({
        error: 'Invalid or expired token'
      });
    });

    it('returns 401 when valid JWT references a deleted user', async () => {
      const registerResponse = await request(app).post('/api/auth/register').send({
        name: 'Temp User',
        email: 'temp@example.com',
        password: 'Password123!'
      });

      const token = registerResponse.body.token as string;
      await database.delete(users).where(eq(users.email, 'temp@example.com'));

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: 'Authentication required'
      });
    });

    it('returns 200 with public profile for a valid JWT', async () => {
      const registerResponse = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!'
      });

      const token = registerResponse.body.token as string;
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        user: {
          id: registerResponse.body.user.id,
          name: 'Jane Doe',
          email: 'jane@example.com',
          role: 'user',
          createdAt: expect.any(String)
        }
      });
      expect(response.body.user.passwordHash).toBeUndefined();
    });
  });

  describe('requireAdmin RBAC guard', () => {
    function createAdminProtectedTestApp() {
      const testApp = express();
      const authenticate = createAuthenticateMiddleware(tokenService);

      testApp.get('/admin-only', authenticate, requireAdmin, (_request, response) => {
        response.status(200).json({ ok: true });
      });
      testApp.use(errorHandler);
      return testApp;
    }

    it('returns 403 Forbidden for standard authenticated users', async () => {
      const registerResponse = await request(app).post('/api/auth/register').send({
        name: 'Normal User',
        email: 'normal@example.com',
        password: 'Password123!'
      });

      const testApp = createAdminProtectedTestApp();
      const response = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${registerResponse.body.token}`);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({
        error: 'Admin access required'
      });
    });

    it('allows access for admin users', async () => {
      const passwordHash = await bcrypt.hash('AdminPass123!', 10);
      const [adminUser] = await database
        .insert(users)
        .values({
          name: 'Admin User',
          email: 'admin@example.com',
          passwordHash,
          role: 'admin'
        })
        .returning();

      const adminToken = tokenService.signAccessToken({
        sub: adminUser.id,
        email: adminUser.email,
        role: adminUser.role
      });

      const testApp = createAdminProtectedTestApp();
      const response = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    });
  });
});
