import { Router } from 'express';
import {
  createAuthController,
  loginBodySchema,
  registerBodySchema
} from '../controllers/auth.controller';
import { createAuthenticateMiddleware } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validateRequest';
import { AuthService } from '../services/auth.service';
import { TokenService } from '../services/token.service';

export function createAuthRouter(
  authService?: AuthService,
  tokenService?: TokenService
): Router {
  const router = Router();
  const resolvedTokenService = tokenService ?? new TokenService();
  const resolvedAuthService = authService ?? new AuthService(undefined, resolvedTokenService);
  const authenticate = createAuthenticateMiddleware(resolvedTokenService);
  const controller = createAuthController(resolvedAuthService);

  router.post('/register', validateBody(registerBodySchema), controller.register);
  router.post('/login', validateBody(loginBodySchema), controller.login);
  router.get('/me', authenticate, controller.getCurrentUser);

  return router;
}
