import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, AuthUser } from '../context/AuthContext';
import { LandingPage } from '../pages/LandingPage';

function renderLandingPage(initialUser: AuthUser | null = null) {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider initialUser={initialUser}>
        <LandingPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('LandingPage', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true
    });
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  });

  it('renders floating glassmorphic navbar with TicketFlow brand and guest auth actions', () => {
    renderLandingPage();

    const navigation = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(navigation).getByText('TICKETFLOW')).toBeInTheDocument();
    expect(within(navigation).getByText('LIVE EVENT TICKETING')).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'Explore Events' })).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'How It Works' })).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'Venues' })).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'Host an Event' })).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'About Us' })).toBeInTheDocument();
    expect(within(navigation).getByPlaceholderText(/search artists, cities/i)).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'Log In' })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(within(navigation).getByRole('link', { name: 'Create Account' })).toHaveAttribute(
      'href',
      '/register'
    );
  });

  it('renders initial centered hero screen before scrolling', () => {
    renderLandingPage();

    expect(
      screen.getByRole('heading', { name: /where moments turn into memories/i })
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/event, artist, venue/i)).toBeInTheDocument();
    expect(screen.getByText('Anywhere')).toBeInTheDocument();
    expect(screen.getByText('All Dates')).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search events/i })).toBeInTheDocument();
    expect(screen.getByText(/over 1\.2m\+ tickets booked/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /scroll to explore events/i })).toBeInTheDocument();

    const heroSection = screen.getByTestId('hero-section');
    expect(heroSection).toHaveAttribute('data-scrolled', 'false');
  });

  it('transitions smoothly into split showcase layout with Neon Waves card and floating chips on scroll', () => {
    renderLandingPage();

    Object.defineProperty(window, 'scrollY', { value: 220, configurable: true });
    fireEvent.scroll(window);

    const heroSection = screen.getByTestId('hero-section');
    expect(heroSection).toHaveAttribute('data-scrolled', 'true');

    const showcase = screen.getByTestId('hero-showcase');
    expect(showcase).toHaveAttribute('aria-hidden', 'false');
    expect(screen.getByText('NEON WAVES MUSIC FESTIVAL 2026')).toBeInTheDocument();
    expect(screen.getByText('$65.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeInTheDocument();
    expect(screen.getByText(/trending: indie rock gala/i)).toBeInTheDocument();
    expect(screen.getByText(/2 tickets reserved for metropolis symphony/i)).toBeInTheDocument();
    expect(screen.getByText(/42 new events added today/i)).toBeInTheDocument();
  });

  it('triggers hero transition when clicking Scroll to explore events button', async () => {
    const user = userEvent.setup();
    renderLandingPage();

    const scrollCue = screen.getByRole('button', { name: /scroll to explore events/i });
    await user.click(scrollCue);

    expect(screen.getByTestId('hero-section')).toHaveAttribute('data-scrolled', 'true');
  });

  it('filters Trending Live Events interactively by category tab and renders highlights and footer', async () => {
    const user = userEvent.setup();
    renderLandingPage();

    expect(screen.getByText('Trending Live Events')).toBeInTheDocument();
    expect(screen.getByText('Global Tech Summit 2026')).toBeInTheDocument();
    expect(screen.getByText('Metropolitan Symphony Gala')).toBeInTheDocument();
    expect(screen.getByText('Championship Basketball Finals')).toBeInTheDocument();
    expect(screen.getByText('Broadway Night: Hamilton')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sports' }));
    expect(screen.getByText('Championship Basketball Finals')).toBeInTheDocument();
    expect(screen.queryByText('Global Tech Summit 2026')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All Events' }));
    expect(screen.getByText('Global Tech Summit 2026')).toBeInTheDocument();

    expect(screen.getByText('Instant Secure Booking')).toBeInTheDocument();
    expect(screen.getByText('Flexible Cancellations')).toBeInTheDocument();
    expect(screen.getByText('Verified Organizers')).toBeInTheDocument();
    expect(screen.getByText(/planning an event\? sell tickets on ticketflow\./i)).toBeInTheDocument();
    expect(screen.getByText('34k+ Confirmed Bookings')).toBeInTheDocument();
  });

  it('renders authenticated user pill and shows Admin Dashboard only for admin role', () => {
    const standardUser: AuthUser = {
      id: 'user-1',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      role: 'user',
      createdAt: '2026-12-12T00:00:00.000Z'
    };

    const { unmount } = renderLandingPage(standardUser);
    expect(screen.getByText(/alex morgan/i)).toBeInTheDocument();
    expect(screen.getByText(/member/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin Dashboard' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    unmount();

    const adminUser: AuthUser = {
      id: 'admin-1',
      name: 'Sarah Jenkins',
      email: 'sarah@ticketflow.com',
      role: 'admin',
      createdAt: '2026-12-12T00:00:00.000Z'
    };

    renderLandingPage(adminUser);
    expect(screen.getByText(/sarah jenkins/i)).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Admin Dashboard' })).toBeInTheDocument();
  });
});
