import { Router } from 'express';
import { createHealthController, DatabaseHealthCheck } from '../controllers/health.controller';

export function createHealthRouter(checkDatabaseHealth: DatabaseHealthCheck): Router {
  const router = Router();
  router.get('/', createHealthController(checkDatabaseHealth));
  return router;
}
