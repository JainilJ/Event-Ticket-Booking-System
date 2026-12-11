import { NextFunction, Request, Response } from 'express';

export type DatabaseHealthCheck = () => Promise<boolean>;

export function createHealthController(checkDatabaseHealth: DatabaseHealthCheck) {
  return async (_request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const isDatabaseHealthy = await checkDatabaseHealth();
      const timestamp = new Date().toISOString();

      if (!isDatabaseHealthy) {
        response.status(503).json({
          status: 'error',
          database: 'disconnected',
          timestamp
        });
        return;
      }

      response.status(200).json({
        status: 'ok',
        database: 'connected',
        timestamp
      });
    } catch (error) {
      next(error);
    }
  };
}
