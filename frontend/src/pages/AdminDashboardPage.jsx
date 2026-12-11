import { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi, bookingsApi, categoriesApi, eventsApi } from '../api/client';
import AddSeatsModal from '../components/AddSeatsModal';
import EventFormModal from '../components/EventFormModal';
import { CornerLeaf } from '../components/LeafAccent';
import { downloadCsv } from '../utils/csv';
import { capitalizeCategory, formatEventDate, formatPrice } from '../utils/formatters';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Platform Overview', icon: 'dashboard' },
  { id: 'events', label: 'Events & Inventory', icon: 'event' },
  { id: 'categories', label: 'Categories', icon: 'category' },
  { id: 'users', label: 'Users', icon: 'group' },
  { id: 'bookings', label: 'Bookings & Payments', icon: 'receipt_long' },
  { id: 'checkin', label: 'Gate Check-in & Attendees', icon: 'qr_code_scanner' },
  { id: 'analytics', label: 'Reports & Analytics', icon: 'analytics' },
];

export default function AdminDashboardPage({ onToast }) {
  const [section, setSection] = useState('overview');
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals & inspect states
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatEvent, setSeatEvent] = useState(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', is_active: true });
  const [catError, setCatError] = useState('');

  const [inspectUser, setInspectUser] = useState(null);
  const [inspectBooking, setInspectBooking] = useState(null);

  // Filters
  const [eventFilter, setEventFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [attendeeEventId, setAttendeeEventId] = useState('');
  const [checkInRef, setCheckInRef] = useState('');
  const [checkInResult, setCheckInResult] = useState(null);
  const [checkInError, setCheckInError] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [evData, catData, userData, bkData, anData] = await Promise.all([
        eventsApi.list({ includePast: true }),
        categoriesApi.list(),
        authApi.listUsers(),
        bookingsApi.allBookings(),
        eventsApi.analytics(),
      ]);
      setEvents(evData);
      setCategories(catData);
      setUsers(userData);
      setBookings(bkData);
      setAnalytics(anData);
    } catch (err) {
      setError(err.message || 'Unable to load admin operations data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const refreshAnalyticsAndBookings = useCallback(async () => {
    try {
      const [bkData, anData] = await Promise.all([
        bookingsApi.allBookings(),
        eventsApi.analytics(),
      ]);
      setBookings(bkData);
      setAnalytics(anData);
    } catch {
      // keep existing state if refresh fails transiently
    }
  }, []);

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
    refreshAnalyticsAndBookings();
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete "${ev.name}" (${ev.event_code})? This cannot be undone.`)) {
      return;
    }
    try {
      await eventsApi.remove(ev.id);
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
      onToast(`Deleted ${ev.event_code}.`);
      refreshAnalyticsAndBookings();
    } catch (err) {
      setError(err.message || 'Failed to delete event.');
    }
  };

  const handleAddSeats = async (eventId, seats) => {
    const updated = await eventsApi.addSeats(eventId, seats);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
    onToast(`Added ${seats} seats to ${updated.event_code}.`);
    refreshAnalyticsAndBookings();
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setCatError('');
    try {
      if (editingCategory) {
        const updated = await categoriesApi.update(editingCategory.id, catForm);
        setCategories((prev) => prev.map((c) => (c.id === editingCategory.id ? updated : c)));
        onToast(`Updated category "${updated.name}".`);
      } else {
        const created = await categoriesApi.create(catForm);
        setCategories((prev) => [...prev, created]);
        onToast(`Added category "${created.name}".`);
      }
      setCatModalOpen(false);
      setEditingCategory(null);
      setCatForm({ name: '', description: '', is_active: true });
    } catch (err) {
      setCatError(err.message || 'Unable to save category.');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await categoriesApi.remove(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      onToast(`Deleted category "${cat.name}".`);
    } catch (err) {
      setError(err.message || 'Failed to delete category.');
    }
  };

  const handleToggleUserStatus = async (target) => {
    try {
      const updated = await authApi.toggleUserStatus(target.id);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      onToast(
        `${updated.username} is now ${updated.is_active ? 'Active' : 'Deactivated'}.`
      );
    } catch (err) {
      setError(err.message || 'Unable to toggle user status.');
    }
  };

  const handleGateCheckIn = async (refInput) => {
    const ref = (refInput ?? checkInRef).trim();
    if (!ref) return;
    setCheckInError('');
    setCheckInResult(null);
    try {
      const checkedBooking = await bookingsApi.checkIn(ref);
      setCheckInResult(checkedBooking);
      setBookings((prev) => prev.map((b) => (b.id === checkedBooking.id ? checkedBooking : b)));
      onToast(`Checked in ${checkedBooking.booking_reference}!`);
      refreshAnalyticsAndBookings();
    } catch (err) {
      setCheckInError(err.message || 'Verification failed.');
    }
  };

  const filteredEvents = useMemo(() => {
    const now = new Date();
    return events.filter((ev) => {
      const past = new Date(ev.date_time) <= now;
      const soldOut = Number(ev.seats_available) === 0;
      if (eventFilter === 'upcoming') return !past && !soldOut;
      if (eventFilter === 'soldout') return soldOut;
      if (eventFilter === 'past') return past;
      return true;
    });
  }, [events, eventFilter]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (bookingSearch.trim()) {
        const q = bookingSearch.trim().toLowerCase();
        return (
          b.booking_reference.toLowerCase().includes(q) ||
          b.username.toLowerCase().includes(q) ||
          b.event.name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const attendees = useMemo(() => {
    return bookings.filter((b) => {
      if (b.status !== 'confirmed') return false;
      if (attendeeEventId && String(b.event.id) !== String(attendeeEventId)) return false;
      return true;
    });
  }, [bookings, attendeeEventId]);

  const maxCategoryRevenue = useMemo(() => {
    if (!analytics?.by_category?.length) return 1;
    return Math.max(1, ...analytics.by_category.map((c) => Number(c.revenue)));
  }, [analytics]);

  return (
    <div className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col lg:flex-row gap-gutter-lg flex-1">
      {/* Governance Console Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-md self-start lg:sticky lg:top-20">
        <div className="flex flex-col gap-gutter-sm">
          <div className="px-gutter-sm py-gutter-xs border-b border-subtle-green-grey">
            <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
              Governance Console
            </span>
            <p className="font-title text-title-md text-primary-text">Evently Operations</p>
          </div>
          <nav aria-label="Admin sections" className="flex lg:flex-col gap-gutter-xs overflow-x-auto pb-1 lg:pb-0">
            {SIDEBAR_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-md whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-deep-forest-green text-on-deep-forest-green'
                      : 'text-secondary-text hover:bg-soft-mint hover:text-deep-forest-green'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex relative overflow-hidden bg-soft-mint border border-subtle-green-grey rounded-lg p-gutter-md flex-col gap-gutter-xs">
          <CornerLeaf className="-bottom-3 -right-2 w-[48px] h-[60px]" />
          <span className="relative z-10 font-label text-label-sm text-secondary-text">Database Status</span>
          <span className="relative z-10 font-label text-label-md text-deep-forest-green">
            SQLite Connected • Live
          </span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
              Admin & Operations Portal
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-md text-primary-text">
              {SIDEBAR_ITEMS.find((i) => i.id === section)?.label}
            </h1>
          </div>

          <div className="flex flex-wrap gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setFormModalOpen(true);
              }}
              className="inline-flex items-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span>Create Event</span>
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-xl p-gutter-md">
            {error}
          </p>
        )}

        {loading ? (
          <div className="h-64 bg-pure-white border border-subtle-green-grey rounded-xl animate-pulse" />
        ) : section === 'overview' ? (
          <div className="flex flex-col gap-gutter-lg">
            {/* KPI Grid */}
            <section className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md">
              {[
                { label: 'Total Events', value: analytics?.total_events ?? events.length, icon: 'event' },
                {
                  label: 'Seats Available',
                  value: Number(analytics?.total_seats_available ?? 0).toLocaleString('en-IN'),
                  icon: 'chair',
                },
                {
                  label: 'Tickets Sold',
                  value: analytics?.total_tickets_sold ?? 0,
                  icon: 'confirmation_number',
                },
                {
                  label: 'Gross Revenue',
                  value: formatPrice(analytics?.total_revenue ?? 0),
                  icon: 'payments',
                },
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

            {/* Category Revenue Breakdown + Recent Bookings */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg">
              <section className="xl:col-span-5 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm text-primary-text">
                  Revenue by Category
                </h2>
                <div className="flex flex-col gap-gutter-sm">
                  {(analytics?.by_category || []).map((cat) => {
                    const pct = Math.max(
                      6,
                      Math.round((Number(cat.revenue) / maxCategoryRevenue) * 100)
                    );
                    return (
                      <div key={cat.category} className="flex flex-col gap-1">
                        <div className="flex justify-between text-body-sm">
                          <span className="font-label text-primary-text">
                            {capitalizeCategory(cat.category)} ({cat.events_count})
                          </span>
                          <span className="font-label text-deep-forest-green tabular-nums">
                            {formatPrice(cat.revenue)}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-warm-ivory overflow-hidden">
                          <div
                            className="h-full rounded-full bg-deep-forest-green"
                            style={{ width: `${Number(cat.revenue) > 0 ? pct : 4}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="xl:col-span-7 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-sm text-primary-text">
                    Recent Bookings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('bookings')}
                    className="font-label text-label-sm text-deep-forest-green hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-body-sm">
                    <thead>
                      <tr className="border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                        <th className="py-2 pr-3">Ref</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Event</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle-green-grey">
                      {bookings.slice(0, 5).map((b) => (
                        <tr key={b.id}>
                          <td className="py-2.5 pr-3 font-label tabular-nums">{b.booking_reference}</td>
                          <td className="py-2.5 pr-3">{b.username}</td>
                          <td className="py-2.5 pr-3">{b.event.name}</td>
                          <td className="py-2.5 pr-3 font-label tabular-nums">
                            {formatPrice(b.total_price)}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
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
            </div>
          </div>
        ) : section === 'events' ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap gap-gutter-xs">
              {[
                { id: 'all', label: `All (${events.length})` },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'soldout', label: 'Sold Out' },
                { id: 'past', label: 'Past' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEventFilter(tab.id)}
                  className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-md border ${
                    eventFilter === tab.id
                      ? 'bg-deep-forest-green text-on-deep-forest-green border-deep-forest-green'
                      : 'bg-pure-white text-primary-text border-subtle-green-grey hover:bg-soft-mint'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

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
                    {filteredEvents.map((ev) => (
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
          </div>
        ) : section === 'categories' ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-md">
              <p className="font-body text-body-sm text-secondary-text">
                Manage event categories displayed across Explore Events and Create Event forms.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(null);
                  setCatForm({ name: '', description: '', is_active: true });
                  setCatError('');
                  setCatModalOpen(true);
                }}
                className="inline-flex items-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-dark-green shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  add
                </span>
                <span>Add New Category</span>
              </button>
            </div>

            <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                      <th className="py-gutter-md px-gutter-md">Category</th>
                      <th className="py-gutter-md px-gutter-md">Description</th>
                      <th className="py-gutter-md px-gutter-md">Events</th>
                      <th className="py-gutter-md px-gutter-md">Status</th>
                      <th className="py-gutter-md px-gutter-md text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle-green-grey text-body-sm">
                    {categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-warm-ivory/60">
                        <td className="py-gutter-md px-gutter-md font-label text-label-md text-primary-text">
                          {cat.name}
                          <span className="block text-label-sm text-secondary-text">/{cat.slug}</span>
                        </td>
                        <td className="py-gutter-md px-gutter-md text-secondary-text">
                          {cat.description || '—'}
                        </td>
                        <td className="py-gutter-md px-gutter-md tabular-nums font-label">
                          {cat.event_count}
                        </td>
                        <td className="py-gutter-md px-gutter-md">
                          <span
                            className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                              cat.is_active
                                ? 'bg-vibrant-lime text-on-vibrant-lime'
                                : 'bg-subtle-green-grey text-secondary-text'
                            }`}
                          >
                            {cat.is_active ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td className="py-gutter-md px-gutter-md">
                          <div className="flex justify-end gap-gutter-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategory(cat);
                                setCatForm({
                                  name: cat.name,
                                  description: cat.description || '',
                                  is_active: cat.is_active,
                                });
                                setCatError('');
                                setCatModalOpen(true);
                              }}
                              className="rounded-full border border-subtle-green-grey px-gutter-md py-gutter-xs font-label text-label-sm hover:bg-warm-ivory"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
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
          </div>
        ) : section === 'users' ? (
          <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                    <th className="py-gutter-md px-gutter-md">User</th>
                    <th className="py-gutter-md px-gutter-md">Email</th>
                    <th className="py-gutter-md px-gutter-md">Role</th>
                    <th className="py-gutter-md px-gutter-md">Bookings</th>
                    <th className="py-gutter-md px-gutter-md">Status</th>
                    <th className="py-gutter-md px-gutter-md text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle-green-grey text-body-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-warm-ivory/60">
                      <td className="py-gutter-md px-gutter-md">
                        <p className="font-label text-label-md text-primary-text">{u.full_name}</p>
                        <p className="text-label-sm text-secondary-text">@{u.username}</p>
                      </td>
                      <td className="py-gutter-md px-gutter-md">{u.email}</td>
                      <td className="py-gutter-md px-gutter-md">
                        <span
                          className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                            u.is_admin
                              ? 'bg-deep-forest-green text-on-deep-forest-green'
                              : 'bg-soft-mint text-deep-forest-green'
                          }`}
                        >
                          {u.is_admin ? 'Admin' : 'Customer'}
                        </span>
                      </td>
                      <td className="py-gutter-md px-gutter-md tabular-nums font-label">
                        {u.booking_count}
                      </td>
                      <td className="py-gutter-md px-gutter-md">
                        <span
                          className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                            u.is_active
                              ? 'bg-vibrant-lime text-on-vibrant-lime'
                              : 'bg-red-100 text-light-error'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-gutter-md px-gutter-md">
                        <div className="flex justify-end gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => setInspectUser(u)}
                            className="rounded-full border border-subtle-green-grey px-gutter-md py-gutter-xs font-label text-label-sm hover:bg-soft-mint"
                          >
                            View
                          </button>
                          {!u.is_admin && (
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              className={`rounded-full border px-gutter-md py-gutter-xs font-label text-label-sm ${
                                u.is_active
                                  ? 'border-red-200 text-light-error hover:bg-red-50'
                                  : 'border-deep-forest-green text-deep-forest-green hover:bg-soft-mint'
                              }`}
                            >
                              {u.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : section === 'bookings' ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search booking ID, user, event..."
                  className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-xs text-body-sm w-64"
                />
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-xs text-body-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'evently-bookings.csv',
                    ['Booking Reference', 'Customer', 'Email', 'Event', 'Tickets', 'Total', 'Status', 'Checked In'],
                    filteredBookings.map((b) => [
                      b.booking_reference,
                      b.username,
                      b.user_email,
                      b.event.name,
                      b.tickets,
                      b.total_price,
                      b.status,
                      b.checked_in ? 'Yes' : 'No',
                    ])
                  )
                }
                className="inline-flex items-center gap-gutter-xs rounded-full border border-subtle-green-grey bg-soft-mint px-gutter-md py-gutter-xs font-label text-label-md text-deep-forest-green hover:bg-vibrant-lime/40 self-start sm:self-auto"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  ios_share
                </span>
                <span>Export CSV</span>
              </button>
            </div>

            <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                      <th className="py-gutter-md px-gutter-md">Booking ID</th>
                      <th className="py-gutter-md px-gutter-md">Customer</th>
                      <th className="py-gutter-md px-gutter-md">Event</th>
                      <th className="py-gutter-md px-gutter-md">Tickets</th>
                      <th className="py-gutter-md px-gutter-md">Total</th>
                      <th className="py-gutter-md px-gutter-md">Status</th>
                      <th className="py-gutter-md px-gutter-md text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle-green-grey text-body-sm">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-warm-ivory/60">
                        <td className="py-gutter-md px-gutter-md font-label tabular-nums">
                          {b.booking_reference}
                        </td>
                        <td className="py-gutter-md px-gutter-md">
                          <p className="font-label text-primary-text">{b.user_full_name}</p>
                          <p className="text-label-sm text-secondary-text">{b.user_email}</p>
                        </td>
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
                        <td className="py-gutter-md px-gutter-md text-right">
                          <button
                            type="button"
                            onClick={() => setInspectBooking(b)}
                            className="rounded-full border border-subtle-green-grey px-gutter-md py-gutter-xs font-label text-label-sm hover:bg-soft-mint"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : section === 'checkin' ? (
          <div className="flex flex-col gap-gutter-lg">
            {/* Gate QR / Reference Verifier */}
            <section className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-sm text-primary-text">
                  Gate Ticket Verifier
                </h2>
                <p className="font-body text-body-sm text-secondary-text">
                  Enter a guest&apos;s Digital Pass reference (e.g. EVT-XXXXXXXX) to verify validity and record gate check-in.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleGateCheckIn();
                }}
                className="flex flex-col sm:flex-row gap-gutter-sm"
              >
                <input
                  value={checkInRef}
                  onChange={(e) => setCheckInRef(e.target.value)}
                  placeholder="Enter booking reference (EVT-...)"
                  className="flex-1 rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm font-label text-body-md uppercase"
                />
                <button
                  type="submit"
                  className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-sm font-label text-label-md hover:bg-dark-green"
                >
                  Verify & Check-In
                </button>
              </form>

              {checkInResult && (
                <div className="bg-soft-mint border border-deep-forest-green rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md">
                  <div>
                    <span className="px-gutter-sm py-0.5 rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
                      Valid Ticket • Checked In
                    </span>
                    <p className="font-label text-label-lg text-primary-text mt-1">
                      {checkInResult.user_full_name} — {checkInResult.event.name} ({checkInResult.tickets} ticket(s))
                    </p>
                  </div>
                  <span className="font-label text-label-md text-deep-forest-green tabular-nums">
                    {checkInResult.booking_reference}
                  </span>
                </div>
              )}

              {checkInError && (
                <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
                  {checkInError}
                </p>
              )}
            </section>

            {/* Attendee List */}
            <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
              <div className="p-gutter-md border-b border-subtle-green-grey flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <h3 className="font-title text-title-md text-primary-text">
                    Confirmed Attendees ({attendees.length})
                  </h3>
                  <select
                    value={attendeeEventId}
                    onChange={(e) => setAttendeeEventId(e.target.value)}
                    className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-1 text-body-sm"
                  >
                    <option value="">All Events</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.event_code} — {ev.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'evently-attendees.csv',
                      ['Attendee', 'Email', 'Reference', 'Event', 'Qty', 'Checked In'],
                      attendees.map((a) => [
                        a.user_full_name,
                        a.user_email,
                        a.booking_reference,
                        a.event.name,
                        a.tickets,
                        a.checked_in ? 'Checked In' : 'Pending',
                      ])
                    )
                  }
                  className="rounded-full border border-subtle-green-grey bg-soft-mint px-gutter-md py-1 font-label text-label-sm text-deep-forest-green hover:bg-vibrant-lime/40 self-start sm:self-auto"
                >
                  Export Attendee List
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-body-sm">
                  <thead>
                    <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                      <th className="py-gutter-md px-gutter-md">Attendee</th>
                      <th className="py-gutter-md px-gutter-md">Reference</th>
                      <th className="py-gutter-md px-gutter-md">Event</th>
                      <th className="py-gutter-md px-gutter-md">Qty</th>
                      <th className="py-gutter-md px-gutter-md">Check-in</th>
                      <th className="py-gutter-md px-gutter-md text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle-green-grey">
                    {attendees.map((a) => (
                      <tr key={a.id}>
                        <td className="py-gutter-md px-gutter-md">
                          <p className="font-label text-primary-text">{a.user_full_name}</p>
                          <p className="text-label-sm text-secondary-text">{a.user_email}</p>
                        </td>
                        <td className="py-gutter-md px-gutter-md font-label tabular-nums">
                          {a.booking_reference}
                        </td>
                        <td className="py-gutter-md px-gutter-md">{a.event.name}</td>
                        <td className="py-gutter-md px-gutter-md tabular-nums">{a.tickets}</td>
                        <td className="py-gutter-md px-gutter-md">
                          <span
                            className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                              a.checked_in
                                ? 'bg-vibrant-lime text-on-vibrant-lime'
                                : 'bg-warm-ivory text-secondary-text border border-subtle-green-grey'
                            }`}
                          >
                            {a.checked_in ? 'Checked In' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-gutter-md px-gutter-md text-right">
                          {!a.checked_in && (
                            <button
                              type="button"
                              onClick={() => handleGateCheckIn(a.booking_reference)}
                              className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-md py-1 font-label text-label-sm hover:bg-dark-green"
                            >
                              Check-in
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          /* Reports & Analytics */
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-md">
              <p className="font-body text-body-sm text-secondary-text">
                Live ticket sales, seat utilization, and gross revenue across events and categories.
              </p>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'evently-analytics-report.csv',
                    ['Event Code', 'Event Name', 'Category', 'Tickets Sold', 'Seats Remaining', 'Revenue'],
                    (analytics?.by_event || []).map((e) => [
                      e.event_code,
                      e.name,
                      e.category,
                      e.tickets_sold,
                      e.seats_available,
                      e.revenue,
                    ])
                  )
                }
                className="inline-flex items-center gap-gutter-xs rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-dark-green shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  download
                </span>
                <span>Export CSV Report</span>
              </button>
            </div>

            <section className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden">
              <div className="p-gutter-md border-b border-subtle-green-grey">
                <h2 className="font-headline text-headline-sm text-primary-text">
                  Event Performance Breakdown
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-body-sm">
                  <thead>
                    <tr className="bg-soft-mint border-b border-subtle-green-grey font-label text-label-sm text-secondary-text">
                      <th className="py-gutter-md px-gutter-md">Code</th>
                      <th className="py-gutter-md px-gutter-md">Event</th>
                      <th className="py-gutter-md px-gutter-md">Category</th>
                      <th className="py-gutter-md px-gutter-md">Tickets Sold</th>
                      <th className="py-gutter-md px-gutter-md">Seats Left</th>
                      <th className="py-gutter-md px-gutter-md">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle-green-grey">
                    {(analytics?.by_event || []).map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-gutter-md px-gutter-md font-label text-deep-forest-green tabular-nums">
                          {ev.event_code}
                        </td>
                        <td className="py-gutter-md px-gutter-md font-label text-primary-text">
                          {ev.name}
                        </td>
                        <td className="py-gutter-md px-gutter-md">{capitalizeCategory(ev.category)}</td>
                        <td className="py-gutter-md px-gutter-md tabular-nums font-label">
                          {ev.tickets_sold}
                        </td>
                        <td className="py-gutter-md px-gutter-md tabular-nums">{ev.seats_available}</td>
                        <td className="py-gutter-md px-gutter-md tabular-nums font-label text-deep-forest-green">
                          {formatPrice(ev.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Event Create / Edit Modal */}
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

      {/* Add Seats Modal */}
      <AddSeatsModal
        event={seatEvent}
        onClose={() => setSeatEvent(null)}
        onAddSeats={handleAddSeats}
      />

      {/* Category Modal */}
      {catModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-modal-title"
          className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-md w-full p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 id="cat-modal-title" className="font-headline text-headline-sm text-primary-text">
                {editingCategory ? `Edit Category — ${editingCategory.name}` : 'Add New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="p-1 rounded-full border border-subtle-green-grey"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-secondary-text">Category Name *</span>
                <input
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g. Comedy"
                  className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-secondary-text">Description</span>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
                />
              </label>
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={catForm.is_active}
                  onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })}
                  className="rounded border-subtle-green-grey text-deep-forest-green"
                />
                <span className="font-label text-label-md text-primary-text">Active in Explore</span>
              </label>
              {catError && (
                <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {catError}
                </p>
              )}
              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-full border border-subtle-green-grey px-gutter-lg py-gutter-xs font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-xs font-label text-label-md hover:bg-dark-green"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect User Modal */}
      {inspectUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-md w-full p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-primary-text">User Account Details</h2>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                className="p-1 rounded-full border border-subtle-green-grey"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-gutter-sm text-body-sm">
              <div><dt className="text-secondary-text">Full Name</dt><dd className="font-label">{inspectUser.full_name}</dd></div>
              <div><dt className="text-secondary-text">Username</dt><dd className="font-label">@{inspectUser.username}</dd></div>
              <div><dt className="text-secondary-text">Email</dt><dd className="font-label">{inspectUser.email}</dd></div>
              <div><dt className="text-secondary-text">Total Bookings</dt><dd className="font-label tabular-nums">{inspectUser.booking_count}</dd></div>
              <div><dt className="text-secondary-text">Status</dt><dd className="font-label">{inspectUser.is_active ? 'Active' : 'Deactivated'}</dd></div>
              <div><dt className="text-secondary-text">Joined</dt><dd className="font-label tabular-nums">{formatEventDate(inspectUser.date_joined)}</dd></div>
            </dl>
            <button
              type="button"
              onClick={() => setInspectUser(null)}
              className="rounded-full bg-deep-forest-green text-on-deep-forest-green py-gutter-xs font-label text-label-md"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Inspect Booking Modal */}
      {inspectBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-md w-full p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-primary-text">
                Booking #{inspectBooking.booking_reference}
              </h2>
              <button
                type="button"
                onClick={() => setInspectBooking(null)}
                className="p-1 rounded-full border border-subtle-green-grey"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-gutter-sm text-body-sm">
              <div><dt className="text-secondary-text">Customer</dt><dd className="font-label">{inspectBooking.user_full_name}</dd></div>
              <div><dt className="text-secondary-text">Email</dt><dd className="font-label">{inspectBooking.user_email}</dd></div>
              <div><dt className="text-secondary-text">Event</dt><dd className="font-label">{inspectBooking.event.name}</dd></div>
              <div><dt className="text-secondary-text">Tickets</dt><dd className="font-label tabular-nums">{inspectBooking.tickets}</dd></div>
              <div><dt className="text-secondary-text">Total Paid</dt><dd className="font-label tabular-nums">{formatPrice(inspectBooking.total_price)}</dd></div>
              <div><dt className="text-secondary-text">Check-in</dt><dd className="font-label">{inspectBooking.checked_in ? 'Checked In' : 'Not Checked In'}</dd></div>
              <div><dt className="text-secondary-text">Payment ID</dt><dd className="font-label tabular-nums">{inspectBooking.payment_id || 'Direct Booking'}</dd></div>
            </dl>
            <button
              type="button"
              onClick={() => setInspectBooking(null)}
              className="rounded-full bg-deep-forest-green text-on-deep-forest-green py-gutter-xs font-label text-label-md"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
