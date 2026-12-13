import { Router } from 'express';
import { createBookingController } from '../controllers/booking.controller';
import { createAuthenticateMiddleware } from '../middleware/auth.middleware';
import { validateUuidParam } from '../middleware/validateRequest';
import { BookingService } from '../services/booking.service';
import { Clock } from '../services/event.service';
import { TokenService } from '../services/token.service';

export function createBookingRouter(
  bookingService?: BookingService,
  tokenService?: TokenService,
  now?: Clock
): Router {
  const router = Router();
  const resolvedTokenService = tokenService ?? new TokenService();
  const resolvedBookingService = bookingService ?? new BookingService(undefined, now);
  const authenticate = createAuthenticateMiddleware(resolvedTokenService);
  const controller = createBookingController(resolvedBookingService);

  router.get('/me', authenticate, controller.listMyBookings);
  router.post('/:id/cancel', authenticate, validateUuidParam('id'), controller.cancelBooking);

  return router;
}
