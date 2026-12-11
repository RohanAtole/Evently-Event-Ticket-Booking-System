import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AuthModal from './components/AuthModal';
import BookingModal from './components/BookingModal';
import EventCard from './components/EventCard';
import { AuthProvider } from './context/AuthContext';

describe('EventCard component', () => {
  it('enables Book button and triggers Details callback for upcoming event', () => {
    const futureIso = new Date(Date.now() + 86400000).toISOString();
    const onBook = vi.fn();
    const onViewDetails = vi.fn();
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
        onViewDetails={onViewDetails}
      />
    );

    const bookBtn = screen.getByRole('button', { name: /Book/i });
    expect(bookBtn).toBeEnabled();
    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Details/i }));
    expect(onViewDetails).toHaveBeenCalledTimes(1);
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

describe('BookingModal 2-step checkout flow', () => {
  it('advances from ticket selection to checkout summary with live total', () => {
    const futureIso = new Date(Date.now() + 86400000).toISOString();
    render(
      <AuthProvider>
        <BookingModal
          event={{
            id: 1,
            name: 'Pune Tech Summit 2026',
            venue: 'JW Marriott, Pune',
            date_time: futureIso,
            ticket_price: '500.00',
            seats_available: 10,
          }}
          onClose={vi.fn()}
          onBooked={vi.fn()}
          onViewBookings={vi.fn()}
        />
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Increase ticket count' }));
    expect(screen.getByText('₹1,000')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Proceed to Checkout' }));
    expect(screen.getByText(/Step 2 of 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Razorpay Checkout/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pay ₹1,000 with Razorpay/i })).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Instant Direct Booking/i));
    expect(screen.getByRole('button', { name: /Confirm Booking \(₹1,000\)/i })).toBeInTheDocument();
  });
});
