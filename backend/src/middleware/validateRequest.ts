import { NextFunction, Request, RequestHandler, Response } from 'express';
import { z, ZodTypeAny } from 'zod';
import { AppError } from './errorHandler';

const uuidSchema = z.string().uuid('Invalid identifier format');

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

export function validateUuidParam(paramName = 'id'): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const parsed = uuidSchema.safeParse(request.params[paramName]);
    if (!parsed.success) {
      next(new AppError('Invalid identifier format', 400));
      return;
    }

    next();
  };
}
