import cors from 'cors';
import express, { Express } from 'express';
import { checkDatabaseHealth as defaultDatabaseHealthCheck } from './config/database';
import { DatabaseHealthCheck } from './controllers/health.controller';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHealthRouter } from './routes/health.routes';

export interface AppDependencies {
  checkDatabaseHealth?: DatabaseHealthCheck;
}

export function createApp(dependencies: AppDependencies = {}): Express {
  const app = express();
  const checkDatabaseHealth = dependencies.checkDatabaseHealth ?? defaultDatabaseHealthCheck;

  app.use(cors());
  app.use(express.json());

  app.use('/api/health', createHealthRouter(checkDatabaseHealth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
