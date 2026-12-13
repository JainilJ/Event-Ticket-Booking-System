import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AuthApiError, fetchCurrentUser, loginUser, registerUser } from '../api/auth.api';

export type UserRole = 'user' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => void;
}

const AUTH_TOKEN_STORAGE_KEY = 'ticketflow_auth_token';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredToken(): string | null {
  return (
    localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ??
    sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
  );
}

function clearStoredToken(): void {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
}

function persistStoredToken(token: string, rememberMe: boolean): void {
  clearStoredToken();
  if (rememberMe) {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  }
}

interface AuthProviderProps {
  children: ReactNode;
  initialUser?: AuthUser | null;
  initialToken?: string | null;
}

export function AuthProvider({
  children,
  initialUser = null,
  initialToken = null
}: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [token, setToken] = useState<string | null>(() =>
    initialToken ?? (initialUser ? null : readStoredToken())
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialUser && Boolean(readStoredToken()));

  useEffect(() => {
    if (initialUser) {
      return;
    }

    const storedToken = readStoredToken();
    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    fetchCurrentUser(storedToken)
      .then((hydratedUser) => {
        if (!isMounted) {
          return;
        }
        setUser(hydratedUser);
        setToken(storedToken);
      })
      .catch((error) => {
        if (!isMounted) {
          return;
        }
        if (error instanceof AuthApiError && error.statusCode === 401) {
          clearStoredToken();
        }
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [initialUser]);

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthUser> => {
    const result = await loginUser({
      email: credentials.email,
      password: credentials.password
    });

    persistStoredToken(result.token, credentials.rememberMe ?? true);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const result = await registerUser(payload);

    persistStoredToken(result.token, true);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
