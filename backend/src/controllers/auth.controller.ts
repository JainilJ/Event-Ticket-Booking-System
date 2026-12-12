import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth.service';

const registerBodySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
});

export function createAuthController(authService: AuthService) {
  return {
    register: async (request: Request, response: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = registerBodySchema.safeParse(request.body);
        if (!parsed.success) {
          response.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid registration payload'
          });
          return;
        }

        const result = await authService.register(parsed.data);
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    }
  };
}
