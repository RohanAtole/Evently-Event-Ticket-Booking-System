import { useCallback, useEffect, useMemo, useState } from 'react';
import { bookingsApi, eventsApi } from '../api/client';
import AddSeatsModal from '../components/AddSeatsModal';
import EventFormModal from '../components/EventFormModal';
import { capitalizeCategory, formatEventDate, formatPrice } from '../utils/formatters';

export default function AdminDashboardPage({ onToast }) {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('events');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatEvent, setSeatEvent] = useState(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [evData, bkData] = await Promise.all([
        eventsApi.list({ includePast: true }),
        bookingsApi.allBookings(),
      ]);
      setEvents(evData);
      setBookings(bkData);
    } catch (err) {
      setError(err.message || 'Unable to load admin operations data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo(() => {
    const totalSeats = events.reduce((acc, ev) => acc + Number(ev.seats_available || 0), 0);
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
    const revenue = confirmedBookings.reduce((acc, b) => acc + Number(b.total_price || 0), 0);
    return {
      eventCount: events.length,
      totalSeats,
      confirmedCount: confirmedBookings.length,
      revenue,
    };
  }, [events, bookings]);

  const handleSaveEvent = async (payload, eventId) => {
    if (eventId) {
      const updated = await eventsApi.update(eventId, payload);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      onToast(`Updated event ${updated.event_code}.`);
    } else {
      const created = await eventsApi.create(payload);
      setEvents((prev) => [...prev, created]);
      onToast(`Created event ${created.event_code}.`);
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete "${ev.name}" (${ev.event_code})? This cannot be undone.`)) {
      return;
    }
    try {
      await eventsApi.remove(ev.id);
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
      onToast(`Deleted ${ev.event_code}.`);
    } catch (err) {
      setError(err.message || 'Failed to delete event.');
    }
  };

  const handleAddSeats = async (eventId, seats) => {
    const updated = await eventsApi.addSeats(eventId, seats);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
    onToast(`Added ${seats} seats to ${updated.event_code}.`);
  };

  return (
    <main className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-section-sm flex flex-col gap-gutter-xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
            Admin Governance Console
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary-text">
            Platform Overview
          </h1>
          <p className="font-body text-body-md text-secondary-text">
            Create, edit, or remove events, allocate additional seat inventory, and audit bookings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormModalOpen(true);
          }}
          className="self-start sm:self-auto inline-flex items-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-sm font-label text-label-lg hover:bg-dark-green"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Create Event</span>
        </button>
      </div>

      {/* KPI Summary Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {[
          { label: 'Total Events', value: metrics.eventCount, icon: 'event' },
          { label: 'Seats Available', value: metrics.totalSeats.toLocaleString('en-IN'), icon: 'chair' },
          { label: 'Confirmed Bookings', value: metrics.confirmedCount, icon: 'confirmation_number' },
          { label: 'Gross Revenue', value: formatPrice(metrics.revenue), icon: 'payments' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between text-secondary-text">
              <span className="font-label text-label-sm">{kpi.label}</span>
              <span className="material-symbols-outlined text-title-md text-deep-forest-green" aria-hidden="true">
                {kpi.icon}
              </span>
            </div>
            <span className="font-headline text-headline-md text-primary-text tabular-nums">
              {kpi.value}
            </span>
          </div>
        ))}
      </section>

      {error && (
        <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-xl p-gutter-md">
          {error}
        </p>
      )}

      {/* Tab Switcher */}
      <div className="inline-flex items-center gap-gutter-xs bg-pure-white border border-subtle-green-grey rounded-full p-1 self-start">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`rounded-full px-gutter-lg py-gutter-xs font-label text-label-md ${
            activeTab === 'events'
              ? 'bg-deep-forest-green text-on-deep-forest-green'
              : 'text-secondary-text hover:text-primary-text'
          }`}
        >
          Manage Events ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`rounded-full px-gutter-lg py-gutter-xs font-label text-label-md ${
            activeTab === 'bookings'
              ? 'bg-deep-forest-green text-on-deep-forest-green'
              : 'text-secondary-text hover:text-primary-text'
          }`}
        >
          All Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <div className="h-64 bg-pure-white border border-subtle-green-grey rounded-xl animate-pulse" />
      ) : activeTab === 'events' ? (
        <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                  <th className="py-gutter-md px-gutter-md">Code</th>
                  <th className="py-gutter-md px-gutter-md">Event</th>
                  <th className="py-gutter-md px-gutter-md">Category</th>
                  <th className="py-gutter-md px-gutter-md">Date & Time</th>
                  <th className="py-gutter-md px-gutter-md">Price</th>
                  <th className="py-gutter-md px-gutter-md">Seats</th>
                  <th className="py-gutter-md px-gutter-md text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle-green-grey text-body-sm">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-warm-ivory/60">
                    <td className="py-gutter-md px-gutter-md font-label text-label-md text-deep-forest-green tabular-nums">
                      {ev.event_code}
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <p className="font-label text-label-md text-primary-text">{ev.name}</p>
                      <p className="text-body-sm text-secondary-text">{ev.venue}</p>
                    </td>
                    <td className="py-gutter-md px-gutter-md">{capitalizeCategory(ev.category)}</td>
                    <td className="py-gutter-md px-gutter-md tabular-nums">
                      {formatEventDate(ev.date_time)}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-label tabular-nums">
                      {formatPrice(ev.ticket_price)}
                    </td>
                    <td className="py-gutter-md px-gutter-md tabular-nums">
                      <span
                        className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                          ev.seats_available > 0
                            ? 'bg-soft-mint text-deep-forest-green'
                            : 'bg-red-100 text-light-error'
                        }`}
                      >
                        {ev.seats_available}
                      </span>
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex items-center justify-end gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => setSeatEvent(ev)}
                          className="rounded-full border border-subtle-green-grey bg-soft-mint px-gutter-md py-gutter-xs font-label text-label-sm text-deep-forest-green hover:bg-vibrant-lime/50"
                        >
                          + Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEvent(ev);
                            setFormModalOpen(true);
                          }}
                          className="rounded-full border border-subtle-green-grey px-gutter-md py-gutter-xs font-label text-label-sm text-primary-text hover:bg-warm-ivory"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev)}
                          className="rounded-full border border-red-200 px-gutter-md py-gutter-xs font-label text-label-sm text-light-error hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                  <th className="py-gutter-md px-gutter-md">Reference</th>
                  <th className="py-gutter-md px-gutter-md">Customer</th>
                  <th className="py-gutter-md px-gutter-md">Event</th>
                  <th className="py-gutter-md px-gutter-md">Tickets</th>
                  <th className="py-gutter-md px-gutter-md">Total</th>
                  <th className="py-gutter-md px-gutter-md">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle-green-grey text-body-sm">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-warm-ivory/60">
                    <td className="py-gutter-md px-gutter-md font-label tabular-nums">
                      {b.booking_reference}
                    </td>
                    <td className="py-gutter-md px-gutter-md">{b.username}</td>
                    <td className="py-gutter-md px-gutter-md">{b.event.name}</td>
                    <td className="py-gutter-md px-gutter-md tabular-nums">{b.tickets}</td>
                    <td className="py-gutter-md px-gutter-md font-label tabular-nums">
                      {formatPrice(b.total_price)}
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <span
                        className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                          b.status === 'confirmed'
                            ? 'bg-vibrant-lime text-on-vibrant-lime'
                            : 'bg-red-100 text-light-error'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {formModalOpen && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setFormModalOpen(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
        />
      )}

      <AddSeatsModal
        event={seatEvent}
        onClose={() => setSeatEvent(null)}
        onAddSeats={handleAddSeats}
      />
    </main>
  );
}
