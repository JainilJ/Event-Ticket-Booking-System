import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { EventService } from '../services/event.service';

export const createEventBodySchema = z.object({
  eventCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Event code must be at least 2 characters')
    .max(64),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(200),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
  category: z.string().trim().min(2, 'Category must be at least 2 characters').max(80),
  dateTime: z.coerce.date({ invalid_type_error: 'Please provide a valid event date and time' }),
  ticketPrice: z.number().nonnegative('Ticket price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .nonnegative('Seats available cannot be negative')
});

export function createEventController(eventService: EventService) {
  return {
    create: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const event = await eventService.createEvent(request.body);
        response.status(201).json({ event });
      } catch (error) {
        next(error);
      }
    }
  };
}
