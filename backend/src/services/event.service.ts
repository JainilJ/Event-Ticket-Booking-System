import { and, asc, eq, gt, gte, ilike, isNull, lte, SQL } from 'drizzle-orm';
import { database } from '../config/database';
import { isPostgresUniqueViolation } from '../db/errors';
import { EventRecord, bookings, events } from '../db/schema';
import { AppError } from '../middleware/errorHandler';

export type Clock = () => Date;

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export function toEventDto(record: EventRecord): EventDto {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category,
    dateTime: record.dateTime,
    ticketPrice: Number(record.ticketPrice),
    seatsAvailable: record.seatsAvailable,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

export class EventService {
  constructor(
    private readonly db = database,
    private readonly now: Clock = () => new Date()
  ) {}

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    if (input.dateTime.getTime() <= this.now().getTime()) {
      throw new AppError('Event date must be in the future', 400);
    }

    const normalizedCode = input.eventCode.trim().toUpperCase();

    const [existing] = await this.db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.eventCode, normalizedCode));

    if (existing) {
      throw new AppError('Event code already exists', 409);
    }

    try {
      const [createdEvent] = await this.db
        .insert(events)
        .values({
          eventCode: normalizedCode,
          name: input.name.trim(),
          venue: input.venue.trim(),
          category: input.category.trim(),
          dateTime: input.dateTime,
          ticketPrice: input.ticketPrice.toFixed(2),
          seatsAvailable: input.seatsAvailable
        })
        .returning();

      return toEventDto(createdEvent);
    } catch (error) {
      // Handle concurrent duplicate event code racing past the pre-insert lookup.
      if (isPostgresUniqueViolation(error)) {
        throw new AppError('Event code already exists', 409);
      }
      throw error;
    }
  }

  async listUpcomingEvents(): Promise<EventDto[]> {
    return this.searchUpcomingEvents({});
  }

  async searchUpcomingEvents(filters: EventSearchFilters): Promise<EventDto[]> {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new AppError('Minimum price cannot exceed maximum price', 400);
    }

    if (
      filters.startDate !== undefined &&
      filters.endDate !== undefined &&
      filters.startDate.getTime() > filters.endDate.getTime()
    ) {
      throw new AppError('Start date cannot be after end date', 400);
    }

    const conditions: SQL[] = [isNull(events.deletedAt), gt(events.dateTime, this.now())];

    if (filters.name) {
      conditions.push(ilike(events.name, `%${filters.name}%`));
    }

    if (filters.venue) {
      conditions.push(ilike(events.venue, `%${filters.venue}%`));
    }

    if (filters.category) {
      conditions.push(ilike(events.category, filters.category));
    }

    if (filters.startDate) {
      conditions.push(gte(events.dateTime, filters.startDate));
    }

    if (filters.endDate) {
      conditions.push(lte(events.dateTime, filters.endDate));
    }

    if (filters.minPrice !== undefined) {
      conditions.push(gte(events.ticketPrice, filters.minPrice.toFixed(2)));
    }

    if (filters.maxPrice !== undefined) {
      conditions.push(lte(events.ticketPrice, filters.maxPrice.toFixed(2)));
    }

    const records = await this.db
      .select()
      .from(events)
      .where(and(...conditions))
      .orderBy(asc(events.dateTime));

    return records.map(toEventDto);
  }

  async updateEvent(eventId: string, input: UpdateEventInput): Promise<EventDto> {
    if (input.dateTime && input.dateTime.getTime() <= this.now().getTime()) {
      throw new AppError('Event date must be in the future', 400);
    }

    const [existingEvent] = await this.db
      .select()
      .from(events)
      .where(and(eq(events.id, eventId), isNull(events.deletedAt)));

    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    const normalizedCode = input.eventCode ? input.eventCode.trim().toUpperCase() : undefined;
    if (normalizedCode && normalizedCode !== existingEvent.eventCode) {
      const [conflictingEvent] = await this.db
        .select({ id: events.id })
        .from(events)
        .where(eq(events.eventCode, normalizedCode));

      if (conflictingEvent) {
        throw new AppError('Event code already exists', 409);
      }
    }

    try {
      const [updatedEvent] = await this.db
        .update(events)
        .set({
          ...(normalizedCode !== undefined ? { eventCode: normalizedCode } : {}),
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
          ...(input.category !== undefined ? { category: input.category.trim() } : {}),
          ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
          ...(input.ticketPrice !== undefined
            ? { ticketPrice: input.ticketPrice.toFixed(2) }
            : {}),
          ...(input.seatsAvailable !== undefined
            ? { seatsAvailable: input.seatsAvailable }
            : {}),
          updatedAt: this.now()
        })
        .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
        .returning();

      if (!updatedEvent) {
        throw new AppError('Event not found', 404);
      }

      return toEventDto(updatedEvent);
    } catch (error) {
      if (isPostgresUniqueViolation(error)) {
        throw new AppError('Event code already exists', 409);
      }
      throw error;
    }
  }

  async softDeleteEvent(eventId: string): Promise<{ eventId: string }> {
    const deletionTime = this.now();

    return this.db.transaction(async (tx) => {
      // Lock the event row first so concurrent bookings cannot slip in before soft-delete.
      const [lockedEvent] = await tx
        .select()
        .from(events)
        .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
        .for('update');

      if (!lockedEvent) {
        throw new AppError('Event not found', 404);
      }

      await tx
        .update(events)
        .set({
          deletedAt: deletionTime,
          updatedAt: deletionTime
        })
        .where(eq(events.id, eventId));

      if (lockedEvent.dateTime.getTime() > deletionTime.getTime()) {
        await tx
          .update(bookings)
          .set({ status: 'cancelled' })
          .where(and(eq(bookings.eventId, eventId), eq(bookings.status, 'confirmed')));
      }

      return { eventId: lockedEvent.id };
    });
  }
}
