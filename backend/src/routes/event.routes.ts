import { Router } from 'express';
import {
  addSeatsBodySchema,
  bookTicketsBodySchema,
  createBookingController
} from '../controllers/booking.controller';
import {
  createEventBodySchema,
  createEventController,
  searchEventsQuerySchema,
  updateEventBodySchema
} from '../controllers/event.controller';
import { createAuthenticateMiddleware, requireAdmin } from '../middleware/auth.middleware';
import { validateBody, validateQuery, validateUuidParam } from '../middleware/validateRequest';
import { BookingService } from '../services/booking.service';
import { Clock, EventService } from '../services/event.service';
import { TokenService } from '../services/token.service';

export function createEventRouter(
  eventService?: EventService,
  tokenService?: TokenService,
  now?: Clock,
  bookingService?: BookingService
): Router {
  const router = Router();
  const resolvedTokenService = tokenService ?? new TokenService();
  const resolvedEventService = eventService ?? new EventService(undefined, now);
  const resolvedBookingService = bookingService ?? new BookingService(undefined, now);
  const authenticate = createAuthenticateMiddleware(resolvedTokenService);
  const controller = createEventController(resolvedEventService);
  const bookingController = createBookingController(resolvedBookingService);

  router.get('/', authenticate, controller.listUpcoming);
  router.get('/search', authenticate, validateQuery(searchEventsQuerySchema), controller.search);
  router.post(
    '/',
    authenticate,
    requireAdmin,
    validateBody(createEventBodySchema),
    controller.create
  );
  router.put(
    '/:id',
    authenticate,
    requireAdmin,
    validateUuidParam('id'),
    validateBody(updateEventBodySchema),
    controller.update
  );
  router.delete('/:id', authenticate, requireAdmin, validateUuidParam('id'), controller.remove);
  router.post(
    '/:id/book',
    authenticate,
    validateUuidParam('id'),
    validateBody(bookTicketsBodySchema),
    bookingController.bookTickets
  );
  router.post(
    '/:id/add-seats',
    authenticate,
    requireAdmin,
    validateUuidParam('id'),
    validateBody(addSeatsBodySchema),
    bookingController.addSeats
  );

  return router;
}
