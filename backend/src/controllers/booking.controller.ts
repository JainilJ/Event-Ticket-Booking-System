import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';
import { BookingService } from '../services/booking.service';

export const bookTicketsBodySchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a positive whole number' })
    .int('Tickets must be a positive whole number')
    .min(1, 'Tickets must be at least 1')
});

export const addSeatsBodySchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a positive whole number' })
    .int('Seats must be a positive whole number')
    .min(1, 'Seats to add must be at least 1')
});

function parseIdempotencyKeyHeader(request: Request): string | undefined {
  const rawHeader = request.header('idempotency-key');
  if (rawHeader === undefined) {
    return undefined;
  }

  const trimmed = rawHeader.trim();
  if (trimmed.length === 0 || trimmed.length > 128) {
    throw new AppError('Invalid Idempotency-Key header', 400);
  }

  return trimmed;
}

export function createBookingController(bookingService: BookingService) {
  return {
    bookTickets: async (
      request: Request,
      response: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const userId = request.authenticatedUser?.id;
        if (!userId) {
          throw new AppError('Authentication required', 401);
        }

        const idempotencyKey = parseIdempotencyKeyHeader(request);
        const result = await bookingService.bookTickets({
          userId,
          eventId: request.params.id,
          tickets: request.body.tickets,
          idempotencyKey
        });

        if (result.replayed) {
          response.setHeader('X-Idempotent-Replay', 'true');
          response.status(200).json({ booking: result.booking });
          return;
        }

        response.status(201).json({ booking: result.booking });
      } catch (error) {
        next(error);
      }
    },
    addSeats: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const event = await bookingService.addSeats(request.params.id, request.body.seats);
        response.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    },
    listMyBookings: async (
      request: Request,
      response: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const userId = request.authenticatedUser?.id;
        if (!userId) {
          throw new AppError('Authentication required', 401);
        }

        const userBookings = await bookingService.listUserBookings(userId);
        response.status(200).json({ bookings: userBookings });
      } catch (error) {
        next(error);
      }
    },
    cancelBooking: async (
      request: Request,
      response: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const userId = request.authenticatedUser?.id;
        if (!userId) {
          throw new AppError('Authentication required', 401);
        }

        const booking = await bookingService.cancelBooking(request.params.id, userId);
        response.status(200).json({ booking });
      } catch (error) {
        next(error);
      }
    }
  };
}
