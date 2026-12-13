import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { EventSearchFilters, EventService } from '../services/event.service';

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

export const updateEventBodySchema = createEventBodySchema
  .partial()
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'At least one field must be provided to update an event'
  });

const optionalTrimmedString = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const optionalDateParam = z.preprocess(
  (value) => (value === '' || value === undefined ? undefined : value),
  z.coerce.date({ invalid_type_error: 'Invalid date filter' }).optional()
);

const optionalPriceParam = z.preprocess(
  (value) => (value === '' || value === undefined ? undefined : value),
  z.coerce.number({ invalid_type_error: 'Invalid price filter' }).nonnegative().optional()
);

export const searchEventsQuerySchema = z.object({
  name: optionalTrimmedString,
  venue: optionalTrimmedString,
  category: optionalTrimmedString,
  startDate: optionalDateParam,
  endDate: optionalDateParam,
  minPrice: optionalPriceParam,
  maxPrice: optionalPriceParam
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
    },
    listUpcoming: async (
      _request: Request,
      response: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const eventsList = await eventService.listUpcomingEvents();
        response.status(200).json({ events: eventsList });
      } catch (error) {
        next(error);
      }
    },
    search: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const eventsList = await eventService.searchUpcomingEvents(
          request.query as unknown as EventSearchFilters
        );
        response.status(200).json({ events: eventsList });
      } catch (error) {
        next(error);
      }
    },
    update: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const event = await eventService.updateEvent(request.params.id, request.body);
        response.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    },
    remove: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const result = await eventService.softDeleteEvent(request.params.id);
        response.status(200).json({
          message: 'Event deleted successfully',
          eventId: result.eventId
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
