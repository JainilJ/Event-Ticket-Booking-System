import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller';
import { AuthService } from '../services/auth.service';
import { TokenService } from '../services/token.service';

export function createAuthRouter(
  authService?: AuthService,
  tokenService?: TokenService
): Router {
  const router = Router();
  const resolvedTokenService = tokenService ?? new TokenService();
  const resolvedAuthService = authService ?? new AuthService(undefined, resolvedTokenService);
  const controller = createAuthController(resolvedAuthService);

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
}
