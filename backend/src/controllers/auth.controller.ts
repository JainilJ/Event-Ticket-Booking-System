import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/errorHandler';
import { AuthService } from '../services/auth.service';

export const registerBodySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
});

export const loginBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required')
});

export function createAuthController(authService: AuthService) {
  return {
    register: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const result = await authService.register(request.body);
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    },
    login: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const result = await authService.login(request.body);
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
    getCurrentUser: async (
      request: Request,
      response: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const authenticatedUser = (request as AuthenticatedRequest).authenticatedUser;
        if (!authenticatedUser) {
          throw new AppError('Authentication required', 401);
        }

        const user = await authService.getUserById(authenticatedUser.id);
        response.status(200).json({ user });
      } catch (error) {
        next(error);
      }
    }
  };
}
