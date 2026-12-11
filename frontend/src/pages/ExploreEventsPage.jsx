import { useCallback, useEffect, useMemo, useState } from 'react';
import { categoriesApi, eventsApi } from '../api/client';
import BookingModal from '../components/BookingModal';
import EventCard from '../components/EventCard';
import { CornerLeaf } from '../components/LeafAccent';
import { CATEGORY_OPTIONS } from '../utils/formatters';

export default function ExploreEventsPage({ onNavigateBookings, onOpenDetails, onToast }) {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState(CATEGORY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & filter state
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('upcoming');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const fetchEvents = useCallback(async (filters = null) => {
    setLoading(true);
    setError('');
    try {
      const hasFilters =
        filters &&
        Object.values(filters).some((val) => val !== undefined && val !== '' && val !== 'all');
      const data = hasFilters ? await eventsApi.search(filters) : await eventsApi.list();
      setEvents(data);
    } catch (err) {
      setError(err.message || 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    categoriesApi
      .list()
      .then((cats) => {
        const active = cats.filter((c) => c.is_active);
        if (active.length > 0) {
          setCategories([
            { value: 'all', label: 'All Categories' },
            ...active.map((c) => ({ value: c.slug, label: c.name })),
          ]);
        }
      })
      .catch(() => {});
  }, [fetchEvents]);

  const handleSearch = (e) => {
    e?.preventDefault();
    fetchEvents({
      name,
      venue,
      category: category === 'all' ? '' : category,
      start_date: startDate,
      end_date: endDate,
      min_price: minPrice,
      max_price: maxPrice,
    });
  };

  const handleCategoryClick = (catValue) => {
    setCategory(catValue);
    fetchEvents({
      name,
      venue,
      category: catValue === 'all' ? '' : catValue,
      start_date: startDate,
      end_date: endDate,
      min_price: minPrice,
      max_price: maxPrice,
    });
  };

  const handleReset = () => {
    setName('');
    setVenue('');
    setCategory('all');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    fetchEvents();
  };

  const sortedEvents = useMemo(() => {
    const copy = [...events];
    if (sortBy === 'price-asc') {
      copy.sort((a, b) => Number(a.ticket_price) - Number(b.ticket_price));
    } else if (sortBy === 'price-desc') {
      copy.sort((a, b) => Number(b.ticket_price) - Number(a.ticket_price));
    } else if (sortBy === 'seats-desc') {
      copy.sort((a, b) => Number(b.seats_available) - Number(a.seats_available));
    } else {
      copy.sort((a, b) => new Date(a.date_time) - new Date(b.date_time));
    }
    return copy;
  }, [events, sortBy]);

  const featuredEvents = useMemo(
    () => sortedEvents.filter((ev) => ev.is_featured).slice(0, 2),
    [sortedEvents]
  );

  const handleBooked = (eventId, ticketsBooked, booking) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, seats_available: Math.max(0, ev.seats_available - ticketsBooked) }
          : ev
      )
    );
    onToast(`Booked ${ticketsBooked} ticket(s) — Ref ${booking.booking_reference}`);
  };

  return (
    <main className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-section-sm flex flex-col gap-gutter-xl">
      {/* Heading & Search Panel */}
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h1 className="font-display text-display-lg-mobile md:text-headline-lg text-primary-text">
            Find your next experience.
          </h1>
          <p className="font-body text-body-md sm:text-body-lg text-secondary-text">
            Explore upcoming events, filter by venue, date, or price range, and reserve seats instantly.
          </p>
        </div>

        <div className="relative">
          <CornerLeaf />
          <form
            onSubmit={handleSearch}
            className="relative z-10 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-md sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end">
            <label className="md:col-span-5 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">Event name</span>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-title-md text-secondary-text" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Search concerts, summits, theatre..."
                  className="w-full rounded-md border border-subtle-green-grey bg-warm-ivory pl-10 pr-gutter-md py-gutter-sm text-body-md focus:border-deep-forest-green focus:bg-pure-white"
                />
              </div>
            </label>

            <label className="md:col-span-4 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">Venue / City</span>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-title-md text-secondary-text" aria-hidden="true">
                  location_on
                </span>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Pune, Mumbai, Bengaluru..."
                  className="w-full rounded-md border border-subtle-green-grey bg-warm-ivory pl-10 pr-gutter-md py-gutter-sm text-body-md focus:border-deep-forest-green focus:bg-pure-white"
                />
              </div>
            </label>

            <div className="md:col-span-3 flex gap-gutter-sm">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm h-[42px] font-label text-label-lg hover:bg-dark-green"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  search
                </span>
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-full border border-subtle-green-grey bg-warm-ivory px-gutter-md h-[42px] font-label text-label-md text-secondary-text hover:text-primary-text"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md pt-gutter-md border-t border-subtle-green-grey items-end">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">From date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">To date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">Min price (₹)</span>
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">Max price (₹)</span>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="5000"
                className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm tabular-nums"
              />
            </label>

            <label className="col-span-2 lg:col-span-1 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary-text">Sort by</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
              >
                <option value="upcoming">Soonest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="seats-desc">Most Seats</option>
              </select>
            </label>
          </div>
          </form>
        </div>
      </section>

      {/* Category Chips */}
      <section aria-label="Event categories" className="flex flex-wrap items-center gap-gutter-sm">
        {categories.map((cat) => {
          const active = category === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => handleCategoryClick(cat.value)}
              className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-md transition-colors ${
                active
                  ? 'bg-deep-forest-green text-on-deep-forest-green'
                  : 'bg-pure-white text-primary-text border border-subtle-green-grey hover:bg-soft-mint'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </section>

      {error && (
        <p role="alert" className="text-body-md font-label text-light-error bg-red-50 border border-red-200 rounded-xl p-gutter-md">
          {error}
        </p>
      )}

      {/* Featured Spotlight */}
      {!loading && featuredEvents.length > 0 && (
        <section className="flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-primary-text">Featured Events</h2>
            <p className="font-body text-body-sm text-secondary-text">
              Handpicked highlights with standout venues and curated experiences.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            {featuredEvents.map((ev) => (
              <EventCard
                key={`feat-${ev.id}`}
                event={ev}
                featured
                onBook={setSelectedEvent}
                onViewDetails={onOpenDetails}
              />
            ))}
          </div>
        </section>
      )}

      {/* All Upcoming Events */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-primary-text">
            All Upcoming Events ({sortedEvents.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl bg-pure-white border border-subtle-green-grey animate-pulse"
              />
            ))}
          </div>
        ) : sortedEvents.length === 0 ? (
          <div className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[40px] text-secondary-text" aria-hidden="true">
              event_busy
            </span>
            <h3 className="font-headline text-headline-sm text-primary-text">
              No matching upcoming events found
            </h3>
            <p className="font-body text-body-sm text-secondary-text">
              Try broadening your search filters or resetting to view all upcoming events.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md"
            >
              Show All Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {sortedEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                onBook={setSelectedEvent}
                onViewDetails={onOpenDetails}
              />
            ))}
          </div>
        )}
      </section>

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
        onViewBookings={onNavigateBookings}
      />
    </main>
  );
}
