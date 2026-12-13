import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider, AuthUser } from '../context/AuthContext';

const adminUser: AuthUser = {
  id: 'admin-1',
  name: 'Sarah Jenkins',
  email: 'admin@ticketflow.com',
  role: 'admin',
  createdAt: '2026-12-12T00:00:00.000Z'
};

const memberUser: AuthUser = {
  id: 'user-1',
  name: 'Alex Morgan',
  email: 'alex@example.com',
  role: 'user',
  createdAt: '2026-12-12T00:00:00.000Z'
};

function renderAdminRoute(initialUser: AuthUser | null = adminUser) {
  return render(
    <MemoryRouter
      initialEntries={['/admin']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider initialUser={initialUser} initialToken={initialUser ? 'admin-jwt' : null}>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects guests to /login and non-admin members to /events', async () => {
    const { unmount } = renderAdminRoute(null);
    expect(
      await screen.findByRole('heading', { name: /welcome to ticketflow/i })
    ).toBeInTheDocument();
    unmount();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ events: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    renderAdminRoute(memberUser);
    expect(
      await screen.findByRole('heading', { name: /live experiences, booked in moments/i })
    ).toBeInTheDocument();
  });

  it('allows admin to create a new event and surfaces duplicate 409 errors', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            event: {
              id: 'ev-new',
              eventCode: 'NEON-2026',
              name: 'Neon Waves Festival',
              venue: 'Metropolis Arena',
              category: 'Music & Festivals',
              dateTime: '2026-12-20T19:00:00.000Z',
              ticketPrice: 65,
              seatsAvailable: 200,
              createdAt: '2026-12-12T00:00:00.000Z',
              updatedAt: '2026-12-12T00:00:00.000Z'
            }
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Event code already exists' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        })
      );

    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findByRole('heading', { name: /admin control hub/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), 'NEON-2026');
    await user.type(screen.getByLabelText(/event name/i), 'Neon Waves Festival');
    await user.type(screen.getByLabelText(/venue/i), 'Metropolis Arena');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Music & Festivals');
    await user.type(screen.getByLabelText(/date and time/i), '2026-12-20T19:00');
    await user.type(screen.getByLabelText(/ticket price/i), '65');
    await user.type(screen.getByLabelText(/seats available/i), '200');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('Neon Waves Festival')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({ method: 'POST' })
    );

    await user.type(screen.getByLabelText(/event code/i), 'NEON-2026');
    await user.type(screen.getByLabelText(/event name/i), 'Duplicate Event');
    await user.type(screen.getByLabelText(/venue/i), 'Hall B');
    await user.type(screen.getByLabelText(/date and time/i), '2026-12-21T19:00');
    await user.type(screen.getByLabelText(/ticket price/i), '40');
    await user.type(screen.getByLabelText(/seats available/i), '50');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists');
  });

  it('allows admin to edit an event and requires confirmation before soft-deleting', async () => {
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
            event: {
              id: 'ev-1',
              eventCode: 'TECH-2026',
              name: 'Global Tech Summit Updated',
              venue: 'Austin Center',
              category: 'Conferences',
              dateTime: '2026-12-28T09:00:00.000Z',
              ticketPrice: 145,
              seatsAvailable: 142,
              createdAt: '2026-12-12T00:00:00.000Z',
              updatedAt: '2026-12-12T00:00:00.000Z'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Event deleted successfully', eventId: 'ev-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
      );

    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findByText('Global Tech Summit 2026')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Global Tech Summit Updated');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Global Tech Summit Updated')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events/ev-1',
      expect.objectContaining({ method: 'PUT' })
    );

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(screen.getByRole('button', { name: /confirm delete/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('button', { name: /confirm delete/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(screen.queryByText('Global Tech Summit Updated')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events/ev-1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('allows admin to add seats to an event inline and surfaces validation/server errors', async () => {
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
            event: {
              id: 'ev-1',
              eventCode: 'TECH-2026',
              name: 'Global Tech Summit 2026',
              venue: 'Austin Center',
              category: 'Conferences',
              dateTime: '2026-12-28T09:00:00.000Z',
              ticketPrice: 120,
              seatsAvailable: 167,
              createdAt: '2026-12-12T00:00:00.000Z',
              updatedAt: '2026-12-12T00:00:00.000Z'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findByText('142 seats')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /\+ seats/i }));
    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '0');
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 1/i);

    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));

    expect(await screen.findByText('167 seats')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/events/ev-1/add-seats',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ seats: 25 })
      })
    );
  });
});
