import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';

function renderAuthRoute(initialPath: '/login' | '/register' = '/login') {
  return render(
    <MemoryRouter
      initialEntries={[initialPath]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('AuthPage & AuthContext session workflow', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Welcome to TicketFlow glass card without Google or Apple social buttons', () => {
    renderAuthRoute('/login');

    expect(screen.getByRole('heading', { name: /welcome to ticketflow/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sign In' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Create Account' })).toHaveAttribute(
      'aria-selected',
      'false'
    );
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/');

    expect(screen.queryByText(/continue with google/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/continue with apple/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/or continue with email/i)).not.toBeInTheDocument();
  });

  it('toggles password visibility between masked and plain text', async () => {
    const user = userEvent.setup();
    renderAuthRoute('/login');

    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput.type).toBe('text');

    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput.type).toBe('password');
  });

  it('switches between Sign In and Create Account tabs and footer prompts', async () => {
    const user = userEvent.setup();
    renderAuthRoute('/login');

    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Create Account' }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^sign up$/i }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it('validates fields client-side before sending network requests', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    renderAuthRoute('/register');

    await user.type(screen.getByLabelText(/full name/i), '   ');
    await user.type(screen.getByLabelText(/email address/i), 'valid@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 characters/i);
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/full name/i));
    await user.type(screen.getByLabelText(/full name/i), 'Alice Johnson');
    await user.clear(screen.getByLabelText(/email address/i));
    await user.type(screen.getByLabelText(/email address/i), 'bad-email');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/email address/i));
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.clear(screen.getByLabelText(/^password$/i));
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('logs in user via API, stores JWT, redirects to home, and logs out cleanly', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          token: 'jwt-login-token',
          user: {
            id: 'user-1',
            name: 'Sarah Jenkins',
            email: 'sarah@ticketflow.com',
            role: 'admin',
            createdAt: '2026-12-12T00:00:00.000Z'
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const user = userEvent.setup();
    renderAuthRoute('/login');

    await user.type(screen.getByLabelText(/email address/i), 'sarah@ticketflow.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Admin@12345');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /where moments turn into memories/i })).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST'
      })
    );
    expect(localStorage.getItem('ticketflow_auth_token')).toBe('jwt-login-token');

    const navigation = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(navigation).getByText('Sarah Jenkins')).toBeInTheDocument();
    expect(within(navigation).getByText('Admin')).toBeInTheDocument();

    await user.click(within(navigation).getByRole('button', { name: /log out/i }));
    expect(localStorage.getItem('ticketflow_auth_token')).toBeNull();
    expect(within(navigation).getByRole('link', { name: 'Log In' })).toBeInTheDocument();
  });

  it('registers new user via API and redirects to home', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          token: 'jwt-register-token',
          user: {
            id: 'user-2',
            name: 'Maya Lin',
            email: 'maya@example.com',
            role: 'user',
            createdAt: '2026-12-12T00:00:00.000Z'
          }
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const user = userEvent.setup();
    renderAuthRoute('/register');

    await user.type(screen.getByLabelText(/full name/i), 'Maya Lin');
    await user.type(screen.getByLabelText(/email address/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /where moments turn into memories/i })).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({ method: 'POST' })
    );
    expect(localStorage.getItem('ticketflow_auth_token')).toBe('jwt-register-token');
    expect(screen.getByText('Maya Lin')).toBeInTheDocument();
  });

  it('displays server error messages on 401 login or 409 duplicate registration', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Invalid email or password' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Email is already registered' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        })
      );

    const user = userEvent.setup();
    renderAuthRoute('/login');

    await user.type(screen.getByLabelText(/email address/i), 'user@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    await user.click(screen.getByRole('tab', { name: 'Create Account' }));
    await user.type(screen.getByLabelText(/full name/i), 'User Name');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
  });

  it('hydrates stored session via GET /api/auth/me and clears expired tokens on 401', async () => {
    localStorage.setItem('ticketflow_auth_token', 'persisted-valid-token');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          user: {
            id: 'user-3',
            name: 'Daniel Park',
            email: 'daniel@example.com',
            role: 'user',
            createdAt: '2026-12-12T00:00:00.000Z'
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const { unmount } = renderAuthRoute('/login');

    await waitFor(() => {
      expect(screen.getByText('Daniel Park')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer persisted-valid-token'
        })
      })
    );
    unmount();

    localStorage.setItem('ticketflow_auth_token', 'expired-token');
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Invalid or expired token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    renderAuthRoute('/login');
    await waitFor(() => {
      expect(localStorage.getItem('ticketflow_auth_token')).toBeNull();
    });
  });

  it('stores JWT in sessionStorage when Remember me is unchecked and hydrates from sessionStorage', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/auth/login') {
        return new Response(
          JSON.stringify({
            token: 'session-only-token',
            user: {
              id: 'user-4',
              name: 'Session User',
              email: 'session@example.com',
              role: 'user',
              createdAt: '2026-12-12T00:00:00.000Z'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url === '/api/auth/me') {
        return new Response(
          JSON.stringify({
            user: {
              id: 'user-4',
              name: 'Session User',
              email: 'session@example.com',
              role: 'user',
              createdAt: '2026-12-12T00:00:00.000Z'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ events: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    const user = userEvent.setup();
    const { unmount } = renderAuthRoute('/login');

    await user.click(screen.getByLabelText(/remember me/i));
    await user.type(screen.getByLabelText(/email address/i), 'session@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Session User')).toBeInTheDocument();
    });

    expect(localStorage.getItem('ticketflow_auth_token')).toBeNull();
    expect(sessionStorage.getItem('ticketflow_auth_token')).toBe('session-only-token');
    unmount();

    renderAuthRoute('/login');
    await waitFor(() => {
      expect(screen.getByText('Session User')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer session-only-token'
        })
      })
    );
  });

  it('clears stale error banners when switching tabs', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Invalid email or password' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const user = userEvent.setup();
    renderAuthRoute('/login');

    await user.type(screen.getByLabelText(/email address/i), 'user@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    await user.click(screen.getByRole('tab', { name: 'Create Account' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('trims name and email before submission and disables submit while request is in flight', async () => {
    let resolveResponse!: (value: Response) => void;
    const pendingResponse = new Promise<Response>((resolve) => {
      resolveResponse = resolve;
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(pendingResponse);

    const user = userEvent.setup();
    renderAuthRoute('/register');

    await user.type(screen.getByLabelText(/full name/i), '  Nina Patel  ');
    await user.type(screen.getByLabelText(/email address/i), '  nina@example.com  ');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');

    const submitButton = screen.getByRole('button', { name: /create account/i });
    await user.click(submitButton);

    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveAttribute('aria-busy', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        body: JSON.stringify({
          name: 'Nina Patel',
          email: 'nina@example.com',
          password: 'Password123!'
        })
      })
    );

    resolveResponse(
      new Response(
        JSON.stringify({
          token: 'jwt-nina',
          user: {
            id: 'user-5',
            name: 'Nina Patel',
            email: 'nina@example.com',
            role: 'user',
            createdAt: '2026-12-12T00:00:00.000Z'
          }
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await waitFor(() => {
      expect(screen.getByText('Nina Patel')).toBeInTheDocument();
    });
  });
});
