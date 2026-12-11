import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EventCard from './components/EventCard';
import AuthModal from './components/AuthModal';
import { AuthProvider } from './context/AuthContext';

describe('EventCard component', () => {
  it('enables Book button for upcoming event with seats available', () => {
    const futureIso = new Date(Date.now() + 86400000).toISOString();
    const onBook = vi.fn();
    render(
      <EventCard
        event={{
          id: 1,
          event_code: 'PTS-2026',
          name: 'Pune Tech Summit 2026',
          venue: 'JW Marriott, Pune',
          category: 'conference',
          date_time: futureIso,
          ticket_price: '499.00',
          seats_available: 40,
          is_featured: true,
        }}
        onBook={onBook}
      />
    );

    const bookBtn = screen.getByRole('button', { name: /Book/i });
    expect(bookBtn).toBeEnabled();
    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledTimes(1);
  });

  it('disables Book button when event is sold out', () => {
    const futureIso = new Date(Date.now() + 86400000).toISOString();
    render(
      <EventCard
        event={{
          id: 2,
          event_code: 'CDW-2026',
          name: 'Creative Design Workshop',
          venue: 'Bengaluru',
          category: 'workshop',
          date_time: futureIso,
          ticket_price: '450.00',
          seats_available: 0,
        }}
        onBook={vi.fn()}
      />
    );

    const btn = screen.getByRole('button', { name: /Sold Out/i });
    expect(btn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    const pastIso = new Date(Date.now() - 86400000).toISOString();
    render(
      <EventCard
        event={{
          id: 3,
          event_code: 'PAST-01',
          name: 'Past Event',
          venue: 'Mumbai',
          category: 'concert',
          date_time: pastIso,
          ticket_price: '500.00',
          seats_available: 25,
        }}
        onBook={vi.fn()}
      />
    );

    const btn = screen.getByRole('button', { name: /Event Started/i });
    expect(btn).toBeDisabled();
  });
});

describe('AuthModal component', () => {
  it('switches between Login and Register modes', () => {
    render(
      <AuthProvider>
        <AuthModal isOpen initialMode="login" onClose={vi.fn()} />
      </AuthProvider>
    );

    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByText('Create your account')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('ananya@evently.in')).toBeInTheDocument();
  });
});
