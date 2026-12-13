import {
  integer,
  numeric,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['user', 'admin']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: userRoleEnum('role').notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const events = pgTable('events', {
  id: uuid('id').defaultRandom().primaryKey(),
  eventCode: varchar('event_code', { length: 64 }).notNull().unique(),
  name: varchar('name', { length: 200 }).notNull(),
  venue: varchar('venue', { length: 200 }).notNull(),
  category: varchar('category', { length: 80 }).notNull(),
  dateTime: timestamp('date_time', { withTimezone: true }).notNull(),
  ticketPrice: numeric('ticket_price', { precision: 10, scale: 2 }).notNull(),
  seatsAvailable: integer('seats_available').notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export type UserRecord = typeof users.$inferSelect;
export type NewUserRecord = typeof users.$inferInsert;
export type UserRole = (typeof userRoleEnum.enumValues)[number];

export type EventRecord = typeof events.$inferSelect;
export type NewEventRecord = typeof events.$inferInsert;
