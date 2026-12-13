import { eq } from 'drizzle-orm';
import { database } from '../config/database';
import { isPostgresUniqueViolation } from '../db/errors';
import { EventRecord, events } from '../db/schema';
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
}
