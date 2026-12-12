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

export interface LoginInput {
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

function isPostgresUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const pgError = error as { code?: string; cause?: { code?: string } };
  return pgError.code === '23505' || pgError.cause?.code === '23505';
}

export class AuthService {
  constructor(
    private readonly db = database,
    private readonly tokenService: TokenService = new TokenService()
  ) {}

  private issueAuthResponse(user: UserRecord): AuthResponse {
    const token = this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role
    });

    return {
      token,
      user: toPublicUser(user)
    };
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedName = input.name.trim();

    const [existingUser] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail));

    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    try {
      // Public registration must always assign standard user role regardless of payload.
      const [createdUser] = await this.db
        .insert(users)
        .values({
          name: normalizedName,
          email: normalizedEmail,
          passwordHash,
          role: 'user'
        })
        .returning();

      return this.issueAuthResponse(createdUser);
    } catch (error) {
      // Handle concurrent duplicate registration racing past the pre-insert check.
      if (isPostgresUniqueViolation(error)) {
        throw new AppError('Email is already registered', 409);
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const [existingUser] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail));

    if (!existingUser) {
      throw new AppError('Invalid email or password', 401);
    }

    const passwordMatches = await bcrypt.compare(input.password, existingUser.passwordHash);
    if (!passwordMatches) {
      throw new AppError('Invalid email or password', 401);
    }

    return this.issueAuthResponse(existingUser);
  }

  async getUserById(userId: string): Promise<PublicUser> {
    const [existingUser] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId));

    if (!existingUser) {
      throw new AppError('Authentication required', 401);
    }

    return toPublicUser(existingUser);
  }
}
