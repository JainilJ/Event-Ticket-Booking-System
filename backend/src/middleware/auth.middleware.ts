import { NextFunction, Request, RequestHandler, Response } from 'express';
import { UserRole } from '../db/schema';
import { AppError } from './errorHandler';
import { TokenService } from '../services/token.service';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

export type AuthenticatedRequest = Request & {
  authenticatedUser?: AuthenticatedUser;
};

export function createAuthenticateMiddleware(
  tokenService: TokenService = new TokenService()
): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const authorizationHeader = request.headers.authorization;
    if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
      next(new AppError('Authentication required', 401));
      return;
    }

    const token = authorizationHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new AppError('Authentication required', 401));
      return;
    }

    try {
      const payload = tokenService.verifyAccessToken(token);
      (request as AuthenticatedRequest).authenticatedUser = {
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
  const authenticatedUser = (request as AuthenticatedRequest).authenticatedUser;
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
