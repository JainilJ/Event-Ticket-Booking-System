import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider, AuthUser } from '../context/AuthContext';

const memberUser: AuthUser = {
  id: 'user-1',
  name: 'Alex Morgan',
  email: 'alex@example.com',
  role: 'user',
  createdAt: '2026-12-12T00:00:00.000Z'
};

function renderBookingsRoute(initialUser: AuthUser | null = memberUser) {
  return render(
    <MemoryRouter
      initialEntries={['/bookings']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider initialUser={initialUser} initialToken={initialUser ? 'test-jwt' : null}>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated guests from /bookings to /login', async () => {
    renderBookingsRoute(null);

    expect(
      await screen.findByRole('heading', { name: /welcome to ticketflow/i })
    ).toBeInTheDocument();
  });

  it('renders bookings, handles inline cancellation for upcoming confirmed bookings, and hides cancel for past or cancelled ones', async () => {
    const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            bookings: [
              {
                id: 'bk-upcoming',
                userId: 'user-1',
                eventId: 'ev-1',
                tickets: 2,
                totalPrice: 130,
                bookedAt: '2026-12-12T10:00:00.000Z',
                status: 'confirmed',
                event: {
                  id: 'ev-1',
                  eventCode: 'NEON-2026',
                  name: 'Neon Waves Festival',
                  venue: 'Metropolis Arena',
                  category: 'Music & Festivals',
                  dateTime: futureIso,
                  ticketPrice: 65,
                  deletedAt: null
                }
              },
              {
                id: 'bk-past',
                userId: 'user-1',
                eventId: 'ev-2',
                tickets: 1,
                totalPrice: 80,
                bookedAt: '2026-12-01T10:00:00.000Z',
                status: 'confirmed',
                event: {
                  id: 'ev-2',
                  eventCode: 'PAST-2026',
                  name: 'Winter Jazz Night',
                  venue: 'Blue Note Club',
                  category: 'Music & Festivals',
                  dateTime: pastIso,
                  ticketPrice: 80,
                  deletedAt: null
                }
              },
              {
                id: 'bk-deleted',
                userId: 'user-1',
                eventId: 'ev-3',
                tickets: 3,
                totalPrice: 270,
                bookedAt: '2026-12-05T10:00:00.000Z',
                status: 'cancelled',
                event: {
                  id: 'ev-3',
                  eventCode: 'DEL-2026',
                  name: 'Cancelled Expo',
                  venue: 'Hall C',
                  category: 'Conferences',
                  dateTime: futureIso,
                  ticketPrice: 90,
                  deletedAt: '2026-12-10T10:00:00.000Z'
                }
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            booking: {
              id: 'bk-upcoming',
              userId: 'user-1',
              eventId: 'ev-1',
              tickets: 2,
              totalPrice: 130,
              bookedAt: '2026-12-12T10:00:00.000Z',
              status: 'cancelled'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const user = userEvent.setup();
    renderBookingsRoute();

    expect(await screen.findByText('Neon Waves Festival')).toBeInTheDocument();
    expect(screen.getByText('NEON-2026')).toBeInTheDocument();
    expect(screen.getByText('$130.00')).toBeInTheDocument();
    expect(screen.getByText('Winter Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Expo')).toBeInTheDocument();
    expect(screen.getByText(/event removed by organizer/i)).toBeInTheDocument();

    // Only the upcoming confirmed booking should expose a Cancel Booking action.
    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(screen.getByRole('button', { name: /confirm cancel/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/bookings/bk-upcoming/cancel',
      expect.objectContaining({ method: 'POST' })
    );
  });
});
