import type { AuthUser, LoginCredentials, RegisterPayload } from '../context/AuthContext';

export interface AuthSuccessResponse {
  token: string;
  user: AuthUser;
}

export class AuthApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'AuthApiError';
    this.statusCode = statusCode;
  }
}

async function parseJsonResponse<TData>(response: Response): Promise<TData> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & TData;
  if (!response.ok) {
    throw new AuthApiError(payload.error ?? 'Authentication request failed', response.status);
  }
  return payload;
}

export async function registerUser(
  payload: RegisterPayload
): Promise<AuthSuccessResponse> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  return parseJsonResponse<AuthSuccessResponse>(response);
}

export async function loginUser(
  credentials: Pick<LoginCredentials, 'email' | 'password'>
): Promise<AuthSuccessResponse> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(credentials)
  });

  return parseJsonResponse<AuthSuccessResponse>(response);
}

export async function fetchCurrentUser(token: string): Promise<AuthUser> {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const payload = await parseJsonResponse<{ user: AuthUser }>(response);
  return payload.user;
}
