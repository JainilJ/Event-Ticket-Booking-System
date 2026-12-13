import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { AppError } from './errorHandler';

export function validateBody<TSchema extends ZodTypeAny>(schema: TSchema): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      next(new AppError(parsed.error.issues[0]?.message ?? 'Invalid request payload', 400));
      return;
    }

    request.body = parsed.data;
    next();
  };
}

export function validateQuery<TSchema extends ZodTypeAny>(schema: TSchema): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.query);
    if (!parsed.success) {
      next(new AppError(parsed.error.issues[0]?.message ?? 'Invalid query parameters', 400));
      return;
    }

    request.query = parsed.data;
    next();
  };
}
