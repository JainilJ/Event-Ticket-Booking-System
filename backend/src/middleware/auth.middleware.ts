import { NextFunction, Request, RequestHandler, Response } from 'express';
import { UserRole } from '../db/schema';
import { TokenService } from '../services/token.service';
import { AppError } from './errorHandler';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

export function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function createAuthenticateMiddleware(
  tokenService: TokenService = new TokenService()
): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      next(new AppError('Authentication required', 401));
      return;
    }

    try {
      const payload = tokenService.verifyAccessToken(token);
      request.authenticatedUser = {
        id: payload.sub,
        email: payload.email,
        role: payload.role
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireAdmin(
  request: Request,
  _response: Response,
  next: NextFunction
): void {
  const authenticatedUser = request.authenticatedUser;
  if (!authenticatedUser) {
    next(new AppError('Authentication required', 401));
    return;
  }

  if (authenticatedUser.role !== 'admin') {
    next(new AppError('Admin access required', 403));
    return;
  }

  next();
}
