import cors from 'cors';
import express, { Express } from 'express';
import { checkDatabaseHealth as defaultDatabaseHealthCheck } from './config/database';
import { DatabaseHealthCheck } from './controllers/health.controller';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import { createHealthRouter } from './routes/health.routes';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { Clock, EventService } from './services/event.service';
import { TokenService } from './services/token.service';

export interface AppDependencies {
  checkDatabaseHealth?: DatabaseHealthCheck;
  authService?: AuthService;
  eventService?: EventService;
  bookingService?: BookingService;
  tokenService?: TokenService;
  now?: Clock;
}

export function createApp(dependencies: AppDependencies = {}): Express {
  const app = express();
  const checkDatabaseHealth = dependencies.checkDatabaseHealth ?? defaultDatabaseHealthCheck;

  app.use(cors());
  app.use(express.json());

  app.use('/api/health', createHealthRouter(checkDatabaseHealth));
  app.use('/api/auth', createAuthRouter(dependencies.authService, dependencies.tokenService));
  app.use(
    '/api/events',
    createEventRouter(
      dependencies.eventService,
      dependencies.tokenService,
      dependencies.now,
      dependencies.bookingService
    )
  );
  app.use(
    '/api/bookings',
    createBookingRouter(dependencies.bookingService, dependencies.tokenService, dependencies.now)
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
