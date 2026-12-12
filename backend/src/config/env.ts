import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@localhost:5434/event_booking_dev'),
  TEST_DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@localhost:5433/event_booking_test'),
  JWT_SECRET: z.string().min(16).default('development-jwt-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().min(1).default('24h'),
  ADMIN_NAME: z.string().trim().min(2).default('TicketFlow Admin'),
  ADMIN_EMAIL: z.string().trim().toLowerCase().email().default('admin@ticketflow.com'),
  ADMIN_PASSWORD: z.string().min(8).default('Admin@12345')
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  throw new Error(`Invalid environment configuration: ${parsedEnvironment.error.message}`);
}

export const env = parsedEnvironment.data;
