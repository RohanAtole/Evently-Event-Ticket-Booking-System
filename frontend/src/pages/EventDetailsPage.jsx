import { useState } from 'react';
import {
  capitalizeCategory,
  formatEventDate,
  formatPrice,
  getEventImage,
  isEventBookable,
} from '../utils/formatters';
import BookingModal from '../components/BookingModal';
import { CornerLeaf } from '../components/LeafAccent';

export default function EventDetailsPage({ event, onBack, onBooked, onNavigateBookings, onToast }) {
  const [saved, setSaved] = useState(false);
  const [tickets, setTickets] = useState(1);
  const [bookingOpen, setBookingOpen] = useState(false);

  if (!event) return null;

  const started = new Date(event.date_time) <= new Date();
  const soldOut = Number(event.seats_available) <= 0;
  const bookable = isEventBookable(event);
  const maxTickets = Math.max(1, Number(event.seats_available || 0));

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    onToast(`Copied link for ${event.name}`);
  };

  return (
    <main className="max-w-6xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-section-sm flex flex-col gap-gutter-xl">
      <div className="flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs rounded-full border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-xs font-label text-label-md text-primary-text hover:bg-soft-mint"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Explore Events</span>
        </button>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-gutter-xs rounded-full border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-xs font-label text-label-sm text-primary-text hover:bg-soft-mint"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              share
            </span>
            <span>Share Event</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSaved((s) => !s);
              onToast(saved ? 'Removed from favorites' : 'Saved to favorites');
            }}
            className={`inline-flex items-center gap-gutter-xs rounded-full border px-gutter-md py-gutter-xs font-label text-label-sm ${
              saved
                ? 'bg-vibrant-lime border-deep-forest-green text-on-vibrant-lime'
                : 'bg-pure-white border-subtle-green-grey text-primary-text hover:bg-soft-mint'
            }`}
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              {saved ? 'favorite' : 'favorite_border'}
            </span>
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative">
        <CornerLeaf />
        <section className="relative z-10 bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6 bg-soft-mint min-h-[280px]">
          <img
            src={getEventImage(event)}
            alt={event.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-soft-mint border border-subtle-green-grey font-label text-label-sm text-deep-forest-green">
                {capitalizeCategory(event.category)}
              </span>
              <span className="font-label text-label-sm text-secondary-text tabular-nums">
                Code: {event.event_code}
              </span>
              {event.is_featured && (
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
                  Featured
                </span>
              )}
            </div>

            <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-primary-text">
              {event.name}
            </h1>

            <div className="flex flex-col gap-gutter-xs text-body-md text-secondary-text pt-gutter-xs">
              <p className="flex items-center gap-gutter-sm tabular-nums">
                <span className="material-symbols-outlined text-deep-forest-green" aria-hidden="true">
                  calendar_today
                </span>
                <span>{formatEventDate(event.date_time)}</span>
              </p>
              <p className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-deep-forest-green" aria-hidden="true">
                  location_on
                </span>
                <span>{event.venue}</span>
              </p>
              <p className="flex items-center gap-gutter-sm tabular-nums">
                <span className="material-symbols-outlined text-deep-forest-green" aria-hidden="true">
                  event_seat
                </span>
                <span>{soldOut ? 'Sold Out (0 seats remaining)' : `${event.seats_available} seats available`}</span>
              </p>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-subtle-green-grey flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm text-secondary-text">Ticket Price</span>
              <p className="font-headline text-headline-md text-primary-text tabular-nums">
                {formatPrice(event.ticket_price)}
              </p>
            </div>

            {bookable ? (
              <div className="flex items-center gap-gutter-sm">
                <div className="inline-flex items-center border border-subtle-green-grey rounded-full bg-warm-ivory px-gutter-xs py-1">
                  <button
                    type="button"
                    aria-label="Decrease detail tickets"
                    disabled={tickets <= 1}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="w-8 h-8 rounded-full hover:bg-pure-white font-label disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="px-gutter-md font-label text-label-lg tabular-nums">{tickets}</span>
                  <button
                    type="button"
                    aria-label="Increase detail tickets"
                    disabled={tickets >= maxTickets}
                    onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                    className="w-8 h-8 rounded-full hover:bg-pure-white font-label disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setBookingOpen(true)}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-sm font-label text-label-lg hover:bg-dark-green"
                >
                  <span>Continue to Booking</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="rounded-full bg-subtle-green-grey text-secondary-text px-gutter-xl py-gutter-sm font-label text-label-lg cursor-not-allowed"
              >
                {started ? 'Event Started' : 'Sold Out'}
              </button>
            )}
          </div>
        </div>
        </section>
      </div>

      {/* About & Schedule */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-primary-text">About This Event</h2>
          <p className="font-body text-body-md text-secondary-text leading-relaxed">
            {event.description ||
              'Join fellow attendees for an unforgettable live experience hosted at one of the region’s premier venues. Instant digital QR passes are issued upon booking.'}
          </p>

          <h3 className="font-title text-title-md text-primary-text pt-gutter-sm">What You Can Expect</h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm text-body-sm text-secondary-text">
            {[
              'Instant Digital QR Pass in My Bookings',
              'Verified Venue & Gate Check-In Support',
              'Real-time Seat Inventory Protection',
              'Self-Service Cancellation Before Start',
            ].map((item) => (
              <li key={item} className="flex items-center gap-gutter-xs bg-soft-mint border border-subtle-green-grey rounded-lg p-gutter-sm">
                <span className="material-symbols-outlined text-deep-forest-green text-label-lg" aria-hidden="true">
                  check_circle
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-primary-text">Event Schedule</h2>
          <div className="flex flex-col gap-gutter-md">
            {[
              { time: 'Doors Open', title: 'QR Check-in & Welcome Lounge', note: 'Present your EVT reference at the gate.' },
              { time: 'Main Session', title: `${event.name} Spotlight`, note: `Hosted live at ${event.venue}.` },
              { time: 'Closing', title: 'Networking & Wrap-up', note: 'Meet organizers and fellow attendees.' },
            ].map((slot) => (
              <div key={slot.time} className="border-l-2 border-deep-forest-green pl-gutter-md flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-deep-forest-green">{slot.time}</span>
                <span className="font-label text-label-md text-primary-text">{slot.title}</span>
                <span className="font-body text-body-sm text-secondary-text">{slot.note}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {bookingOpen && (
        <BookingModal
          event={event}
          initialTickets={tickets}
          onClose={() => setBookingOpen(false)}
          onBooked={onBooked}
          onViewBookings={onNavigateBookings}
        />
      )}
    </main>
  );
}
