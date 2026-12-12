import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { closeDatabasePool, database } from '../config/database';
import { env } from '../config/env';
import { UserRecord, users } from './schema';

export interface AdminSeedInput {
  name: string;
  email: string;
  password: string;
}

export async function seedAdminUser(
  db = database,
  input: AdminSeedInput = {
    name: env.ADMIN_NAME,
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD
  }
): Promise<UserRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = input.name.trim();

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail));

  if (existingUser) {
    if (existingUser.role !== 'admin') {
      const [promotedUser] = await db
        .update(users)
        .set({ role: 'admin' })
        .where(eq(users.id, existingUser.id))
        .returning();
      return promotedUser;
    }
    return existingUser;
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const [createdAdmin] = await db
    .insert(users)
    .values({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
      role: 'admin'
    })
    .returning();

  return createdAdmin;
}

async function runSeedCli(): Promise<void> {
  try {
    const admin = await seedAdminUser();
    console.log(`Seeded admin account: ${admin.email} (${admin.role})`);
  } finally {
    await closeDatabasePool();
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  void runSeedCli();
}
