import { and, eq, isNull, sql } from 'drizzle-orm';
import { database } from '../config/database';
import { isPostgresUniqueViolation } from '../db/errors';
import { BookingRecord, BookingStatus, bookings, events } from '../db/schema';
import { AppError } from '../middleware/errorHandler';
import { Clock, EventDto, toEventDto } from './event.service';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookTicketsInput {
  userId: string;
  eventId: string;
  tickets: number;
  idempotencyKey?: string;
}

export interface BookTicketsResult {
  booking: BookingDto;
  replayed: boolean;
}

export function toBookingDto(record: BookingRecord): BookingDto {
  return {
    id: record.id,
    userId: record.userId,
    eventId: record.eventId,
    tickets: record.tickets,
    totalPrice: Number(record.totalPrice),
    bookedAt: record.bookedAt,
    status: record.status
  };
}

function assertIdempotencyMatches(
  existing: BookingRecord,
  eventId: string,
  tickets: number
): BookingDto {
  if (existing.eventId !== eventId || existing.tickets !== tickets) {
    throw new AppError('Idempotency key already used with different booking parameters', 409);
  }
  return toBookingDto(existing);
}

export class BookingService {
  constructor(
    private readonly db = database,
    private readonly now: Clock = () => new Date()
  ) {}

  async bookTickets(input: BookTicketsInput): Promise<BookTicketsResult> {
    const bookingTime = this.now();

    return this.db.transaction(async (tx) => {
      if (input.idempotencyKey) {
        const [existingBeforeLock] = await tx
          .select()
          .from(bookings)
          .where(
            and(
              eq(bookings.userId, input.userId),
              eq(bookings.idempotencyKey, input.idempotencyKey)
            )
          );

        if (existingBeforeLock) {
          return {
            booking: assertIdempotencyMatches(existingBeforeLock, input.eventId, input.tickets),
            replayed: true
          };
        }
      }

      // Lock the event row first to preserve consistent lock ordering and serialize seat writes.
      const [event] = await tx
        .select()
        .from(events)
        .where(and(eq(events.id, input.eventId), isNull(events.deletedAt)))
        .for('update');

      if (input.idempotencyKey) {
        const [existingAfterLock] = await tx
          .select()
          .from(bookings)
          .where(
            and(
              eq(bookings.userId, input.userId),
              eq(bookings.idempotencyKey, input.idempotencyKey)
            )
          );

        if (existingAfterLock) {
          return {
            booking: assertIdempotencyMatches(existingAfterLock, input.eventId, input.tickets),
            replayed: true
          };
        }
      }

      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime.getTime() <= bookingTime.getTime()) {
        throw new AppError('Cannot book tickets for a past event', 400);
      }

      if (event.seatsAvailable < input.tickets) {
        throw new AppError('Insufficient seats available', 409);
      }

      const unitPriceCents = Math.round(Number(event.ticketPrice) * 100);
      const totalPrice = ((unitPriceCents * input.tickets) / 100).toFixed(2);

      await tx
        .update(events)
        .set({
          seatsAvailable: sql`${events.seatsAvailable} - ${input.tickets}`,
          updatedAt: bookingTime
        })
        .where(eq(events.id, input.eventId));

      try {
        const [createdBooking] = await tx
          .insert(bookings)
          .values({
            userId: input.userId,
            eventId: input.eventId,
            tickets: input.tickets,
            totalPrice,
            bookedAt: bookingTime,
            status: 'confirmed',
            idempotencyKey: input.idempotencyKey ?? null
          })
          .returning();

        return {
          booking: toBookingDto(createdBooking),
          replayed: false
        };
      } catch (error) {
        if (isPostgresUniqueViolation(error)) {
          throw new AppError('Idempotency key already used with different booking parameters', 409);
        }
        throw error;
      }
    });
  }

  async addSeats(eventId: string, seats: number): Promise<EventDto> {
    const updateTime = this.now();

    return this.db.transaction(async (tx) => {
      const [event] = await tx
        .select()
        .from(events)
        .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
        .for('update');

      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime.getTime() <= updateTime.getTime()) {
        throw new AppError('Cannot add seats to a past event', 400);
      }

      const [updatedEvent] = await tx
        .update(events)
        .set({
          seatsAvailable: sql`${events.seatsAvailable} + ${seats}`,
          updatedAt: updateTime
        })
        .where(eq(events.id, eventId))
        .returning();

      return toEventDto(updatedEvent);
    });
  }
}
