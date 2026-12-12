import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { database } from '../src/config/database';
import { users } from '../src/db/schema';
import { seedAdminUser } from '../src/db/seed';

describe('seedAdminUser', () => {
  beforeEach(async () => {
    await database.delete(users);
  });

  it('creates an admin user with a bcrypt-hashed password', async () => {
    const seededAdmin = await seedAdminUser(database, {
      name: 'TicketFlow Admin',
      email: 'Admin@TicketFlow.com',
      password: 'AdminPassword123!'
    });

    expect(seededAdmin.role).toBe('admin');
    expect(seededAdmin.email).toBe('admin@ticketflow.com');
    expect(seededAdmin.name).toBe('TicketFlow Admin');
    expect(seededAdmin.passwordHash).not.toBe('AdminPassword123!');

    const passwordMatches = await bcrypt.compare('AdminPassword123!', seededAdmin.passwordHash);
    expect(passwordMatches).toBe(true);
  });

  it('is idempotent when executed multiple times for the same admin email', async () => {
    const first = await seedAdminUser(database, {
      name: 'TicketFlow Admin',
      email: 'admin@ticketflow.com',
      password: 'AdminPassword123!'
    });

    const second = await seedAdminUser(database, {
      name: 'TicketFlow Admin',
      email: 'admin@ticketflow.com',
      password: 'AdminPassword123!'
    });

    expect(second.id).toBe(first.id);
    expect(second.role).toBe('admin');

    const matchingUsers = await database
      .select()
      .from(users)
      .where(eq(users.email, 'admin@ticketflow.com'));

    expect(matchingUsers).toHaveLength(1);
  });
});
