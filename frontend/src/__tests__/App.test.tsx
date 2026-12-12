import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App', () => {
  it('renders the TicketFlow application landing shell', () => {
    render(<App />);

    const navigation = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(navigation).getByText('TICKETFLOW')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /where moments turn into memories/i })
    ).toBeInTheDocument();
  });
});
