import { Router } from 'express';
import {
  createAuthController,
  loginBodySchema,
  registerBodySchema
} from '../controllers/auth.controller';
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
  const controller = createAuthController(resolvedAuthService);

  router.post('/register', validateBody(registerBodySchema), controller.register);
  router.post('/login', validateBody(loginBodySchema), controller.login);

  return router;
}
