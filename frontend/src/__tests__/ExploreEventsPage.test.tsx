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

function renderEventsRoute(initialUser: AuthUser | null = memberUser) {
  return render(
    <MemoryRouter
      initialEntries={['/events']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider initialUser={initialUser} initialToken={initialUser ? 'test-jwt' : null}>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('ExploreEventsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated guests from /events to /login', async () => {
    renderEventsRoute(null);

    expect(
      await screen.findByRole('heading', { name: /welcome to ticketflow/i })
    ).toBeInTheDocument();
  });

  it('fetches and renders upcoming live events including sold-out status', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          events: [
            {
              id: 'ev-1',
              eventCode: 'TECH-2026',
              name: 'Global Tech Summit 2026',
              venue: 'Austin Center',
              category: 'Conferences',
              dateTime: '2026-12-28T09:00:00.000Z',
              ticketPrice: 120,
              seatsAvailable: 142,
              createdAt: '2026-12-12T00:00:00.000Z',
              updatedAt: '2026-12-12T00:00:00.000Z'
            },
            {
              id: 'ev-2',
              eventCode: 'BWAY-2027',
              name: 'Broadway Night: Hamilton',
              venue: 'Majestic Theatre',
              category: 'Theatre & Arts',
              dateTime: '2027-01-15T19:00:00.000Z',
              ticketPrice: 110,
              seatsAvailable: 0,
              createdAt: '2026-12-12T00:00:00.000Z',
              updatedAt: '2026-12-12T00:00:00.000Z'
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderEventsRoute();

    expect(await screen.findByText('Global Tech Summit 2026')).toBeInTheDocument();
    expect(screen.getByText('TECH-2026')).toBeInTheDocument();
    expect(screen.getByText('142 seats available')).toBeInTheDocument();
    expect(screen.getByText('Broadway Night: Hamilton')).toBeInTheDocument();
    expect(screen.getByText('Sold Out')).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-jwt'
        })
      })
    );
  });

  it('searches events using filters and resets back to full upcoming list', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            events: [
              {
                id: 'ev-1',
                eventCode: 'TECH-2026',
                name: 'Global Tech Summit 2026',
                venue: 'Austin Center',
                category: 'Conferences',
                dateTime: '2026-12-28T09:00:00.000Z',
                ticketPrice: 120,
                seatsAvailable: 142,
                createdAt: '2026-12-12T00:00:00.000Z',
                updatedAt: '2026-12-12T00:00:00.000Z'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            events: [
              {
                id: 'ev-3',
                eventCode: 'NEON-2026',
                name: 'Neon Waves Music Festival 2026',
                venue: 'Metropolis Arena',
                category: 'Music & Festivals',
                dateTime: '2026-12-20T19:00:00.000Z',
                ticketPrice: 65,
                seatsAvailable: 84,
                createdAt: '2026-12-12T00:00:00.000Z',
                updatedAt: '2026-12-12T00:00:00.000Z'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            events: [
              {
                id: 'ev-1',
                eventCode: 'TECH-2026',
                name: 'Global Tech Summit 2026',
                venue: 'Austin Center',
                category: 'Conferences',
                dateTime: '2026-12-28T09:00:00.000Z',
                ticketPrice: 120,
                seatsAvailable: 142,
                createdAt: '2026-12-12T00:00:00.000Z',
                updatedAt: '2026-12-12T00:00:00.000Z'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const user = userEvent.setup();
    renderEventsRoute();

    await screen.findByText('Global Tech Summit 2026');

    await user.type(screen.getByLabelText(/event name/i), 'Neon');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Music & Festivals');
    await user.type(screen.getByLabelText(/min price/i), '50');
    await user.type(screen.getByLabelText(/max price/i), '80');
    await user.click(screen.getByRole('button', { name: /find events/i }));

    expect(await screen.findByText('Neon Waves Music Festival 2026')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('/api/events/search?'),
      expect.any(Object)
    );

    await user.click(screen.getByRole('button', { name: /reset/i }));
    await waitFor(() => {
      expect(screen.getByText('Global Tech Summit 2026')).toBeInTheDocument();
    });
  });

  it('shows validation alert when min price exceeds max price', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ events: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const user = userEvent.setup();
    renderEventsRoute();

    await waitFor(() => {
      expect(screen.getByLabelText(/min price/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/min price/i), '200');
    await user.type(screen.getByLabelText(/max price/i), '50');
    await user.click(screen.getByRole('button', { name: /find events/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      /minimum price cannot exceed maximum price/i
    );
  });
});
