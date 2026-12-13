import { and, desc, eq, isNull, sql } from 'drizzle-orm';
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

export interface BookingWithEventDto extends BookingDto {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPrice: number;
    deletedAt: Date | null;
  };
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

  async listUserBookings(userId: string): Promise<BookingWithEventDto[]> {
    const rows = await this.db
      .select({
        booking: bookings,
        event: {
          id: events.id,
          eventCode: events.eventCode,
          name: events.name,
          venue: events.venue,
          category: events.category,
          dateTime: events.dateTime,
          ticketPrice: events.ticketPrice,
          deletedAt: events.deletedAt
        }
      })
      .from(bookings)
      .innerJoin(events, eq(bookings.eventId, events.id))
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.bookedAt));

    return rows.map(({ booking, event }) => ({
      ...toBookingDto(booking),
      event: {
        ...event,
        ticketPrice: Number(event.ticketPrice)
      }
    }));
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingDto> {
    const cancelTime = this.now();

    const [bookingRef] = await this.db
      .select({ eventId: bookings.eventId })
      .from(bookings)
      .where(eq(bookings.id, bookingId));

    if (!bookingRef) {
      throw new AppError('Booking not found', 404);
    }

    return this.db.transaction(async (tx) => {
      // Acquire locks in strict order (events -> bookings) to prevent deadlocks with bookTickets.
      const [lockedEvent] = await tx
        .select()
        .from(events)
        .where(eq(events.id, bookingRef.eventId))
        .for('update');

      const [lockedBooking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .for('update');

      if (!lockedBooking) {
        throw new AppError('Booking not found', 404);
      }

      if (lockedBooking.userId !== userId) {
        throw new AppError('You can only cancel your own bookings', 403);
      }

      if (lockedBooking.status === 'cancelled') {
        throw new AppError('Booking is already cancelled', 409);
      }

      if (!lockedEvent || lockedEvent.dateTime.getTime() <= cancelTime.getTime()) {
        throw new AppError('Cannot cancel a booking after the event has started', 400);
      }

      const [updatedBooking] = await tx
        .update(bookings)
        .set({ status: 'cancelled' })
        .where(eq(bookings.id, bookingId))
        .returning();

      if (!lockedEvent.deletedAt) {
        await tx
          .update(events)
          .set({
            seatsAvailable: sql`${events.seatsAvailable} + ${lockedBooking.tickets}`,
            updatedAt: cancelTime
          })
          .where(eq(events.id, lockedEvent.id));
      }

      return toBookingDto(updatedBooking);
    });
  }
}
