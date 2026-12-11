import { useCallback, useEffect, useMemo, useState } from 'react';
import { bookingsApi } from '../api/client';
import DigitalTicketModal from '../components/DigitalTicketModal';
import { CornerLeaf } from '../components/LeafAccent';
import { formatEventDate, formatPrice, getEventImage } from '../utils/formatters';

export default function MyBookingsPage({ onExploreEvents, onToast }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [ticketBooking, setTicketBooking] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
    } catch (err) {
      setError(err.message || 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking) => {
    setCancellingId(booking.id);
    setError('');
    try {
      const updated = await bookingsApi.cancel(booking.id);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? updated : b)));
      onToast(`Cancelled ${booking.booking_reference}. ${booking.tickets} seat(s) returned.`);
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  const counts = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
    const cancelled = bookings.filter((b) => b.status === 'cancelled').length;
    return { all: bookings.length, confirmed, cancelled };
  }, [bookings]);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (tab !== 'all' && b.status !== tab) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matchRef = b.booking_reference.toLowerCase().includes(q);
        const matchName = b.event.name.toLowerCase().includes(q);
        const matchVenue = b.event.venue.toLowerCase().includes(q);
        return matchRef || matchName || matchVenue;
      }
      return true;
    });
  }, [bookings, tab, query]);

  return (
    <main className="max-w-6xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-section-sm flex flex-col gap-gutter-xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary-text">
            My Bookings
          </h1>
          <p className="font-body text-body-md text-secondary-text">
            View your confirmed passes, digital QR tickets, and manage cancellations before event start.
          </p>
        </div>
        <button
          type="button"
          onClick={onExploreEvents}
          className="self-start sm:self-auto rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green"
        >
          Book Another Event
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="relative">
        <CornerLeaf className="hidden sm:block -top-4 -right-3 w-[50px] h-[64px]" />
        <section className="relative z-10 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-md sm:p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="inline-flex items-center gap-gutter-xs bg-warm-ivory border border-subtle-green-grey rounded-full p-gutter-xs self-start">
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
            { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-md transition-colors ${
                tab === item.id
                  ? 'bg-deep-forest-green text-on-deep-forest-green'
                  : 'text-secondary-text hover:text-primary-text'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-title-md text-secondary-text" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search booking ID or event..."
            className="w-full sm:w-72 rounded-md border border-subtle-green-grey bg-warm-ivory pl-10 pr-gutter-md py-gutter-xs text-body-sm"
          />
        </div>
        </section>
      </div>

      {error && (
        <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-xl p-gutter-md">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex flex-col gap-gutter-md">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-xl bg-pure-white border border-subtle-green-grey animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[40px] text-secondary-text" aria-hidden="true">
            confirmation_number
          </span>
          <h2 className="font-headline text-headline-sm text-primary-text">No bookings found</h2>
          <p className="font-body text-body-sm text-secondary-text">
            {bookings.length === 0
              ? 'You have not booked any tickets yet. Explore upcoming events to reserve your spot.'
              : 'No bookings match your current filter.'}
          </p>
        </div>
      ) : (
        <section className="flex flex-col gap-gutter-md">
          {filtered.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            return (
              <article
                key={booking.id}
                className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-gutter-md">
                  <img
                    src={getEventImage(booking.event)}
                    alt={booking.event.name}
                    className="w-full sm:w-32 h-36 sm:h-24 rounded-lg object-cover border border-subtle-green-grey shrink-0"
                  />
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span
                        className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full ${
                          isConfirmed
                            ? 'bg-vibrant-lime text-on-vibrant-lime'
                            : 'bg-red-100 text-light-error'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </span>
                      {booking.checked_in && (
                        <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-soft-mint border border-subtle-green-grey text-deep-forest-green">
                          Checked In
                        </span>
                      )}
                      <span className="font-label text-label-sm text-secondary-text tabular-nums">
                        Ref: {booking.booking_reference}
                      </span>
                      <span className="font-label text-label-sm text-secondary-text tabular-nums">
                        Booked {formatEventDate(booking.booked_at)}
                      </span>
                    </div>

                    <h2 className="font-title text-title-lg text-primary-text">{booking.event.name}</h2>
                    <p className="font-body text-body-sm text-secondary-text tabular-nums">
                      {formatEventDate(booking.event.date_time)} • {booking.event.venue}
                    </p>
                    <p className="font-label text-label-md text-primary-text tabular-nums">
                      {booking.tickets} × Ticket(s) • Total {formatPrice(booking.total_price)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
                  {isConfirmed && (
                    <button
                      type="button"
                      onClick={() => setTicketBooking(booking)}
                      className="inline-flex items-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        qr_code_2
                      </span>
                      <span>View Ticket</span>
                    </button>
                  )}

                  {booking.can_cancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking)}
                      className="inline-flex items-center gap-gutter-xs rounded-full border border-red-300 bg-pure-white px-gutter-lg py-gutter-sm font-label text-label-md text-light-error hover:bg-red-50 disabled:opacity-50"
                    >
                      <span>{cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <DigitalTicketModal booking={ticketBooking} onClose={() => setTicketBooking(null)} />
    </main>
  );
}
