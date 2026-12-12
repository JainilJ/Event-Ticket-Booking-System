import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '../db/schema';
import { AppError } from '../middleware/errorHandler';

export interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export class TokenService {
  constructor(
    private readonly jwtSecret: string = env.JWT_SECRET,
    private readonly jwtExpiresIn: string = env.JWT_EXPIRES_IN
  ) {}

  signAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn as jwt.SignOptions['expiresIn']
    });
  }

  verifyAccessToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload;
      if (
        typeof decoded.sub !== 'string' ||
        typeof decoded.email !== 'string' ||
        (decoded.role !== 'user' && decoded.role !== 'admin')
      ) {
        throw new AppError('Invalid or expired token', 401);
      }

      return {
        sub: decoded.sub,
        email: decoded.email,
        role: decoded.role
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Invalid or expired token', 401);
    }
  }
}
