import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { database } from '../config/database';
import { UserRecord, UserRole, users } from '../db/schema';
import { AppError } from '../middleware/errorHandler';
import { TokenService } from './token.service';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

export class AuthService {
  constructor(
    private readonly db = database,
    private readonly tokenService: TokenService = new TokenService()
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const [existingUser] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email));

    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    // Public registration must always assign standard user role regardless of payload.
    const [createdUser] = await this.db
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'user'
      })
      .returning();

    const token = this.tokenService.signAccessToken({
      sub: createdUser.id,
      email: createdUser.email,
      role: createdUser.role
    });

    return {
      token,
      user: toPublicUser(createdUser)
    };
  }
}
