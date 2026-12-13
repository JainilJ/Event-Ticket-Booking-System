import { Router } from 'express';
import {
  createEventBodySchema,
  createEventController,
  searchEventsQuerySchema,
  updateEventBodySchema
} from '../controllers/event.controller';
import { createAuthenticateMiddleware, requireAdmin } from '../middleware/auth.middleware';
import { validateBody, validateQuery, validateUuidParam } from '../middleware/validateRequest';
import { Clock, EventService } from '../services/event.service';
import { TokenService } from '../services/token.service';

export function createEventRouter(
  eventService?: EventService,
  tokenService?: TokenService,
  now?: Clock
): Router {
  const router = Router();
  const resolvedTokenService = tokenService ?? new TokenService();
  const resolvedEventService = eventService ?? new EventService(undefined, now);
  const authenticate = createAuthenticateMiddleware(resolvedTokenService);
  const controller = createEventController(resolvedEventService);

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

  return router;
}
