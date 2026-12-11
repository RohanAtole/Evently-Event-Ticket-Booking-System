import { useEffect, useState } from 'react';
import { categoriesApi } from '../api/client';
import { CATEGORY_OPTIONS } from '../utils/formatters';

function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function EventFormModal({ initialEvent, onClose, onSave }) {
  const isEditing = Boolean(initialEvent);
  const [categoryOptions, setCategoryOptions] = useState(
    CATEGORY_OPTIONS.filter((c) => c.value !== 'all')
  );
  const [form, setForm] = useState({
    event_code: '',
    name: '',
    venue: '',
    category: 'conference',
    date_time: '',
    ticket_price: '499',
    seats_available: '100',
    description: '',
    image_url: '',
    is_featured: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    categoriesApi
      .list()
      .then((cats) => {
        if (cats.length > 0) {
          setCategoryOptions(cats.map((c) => ({ value: c.slug, label: c.name })));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialEvent) {
      setForm({
        event_code: initialEvent.event_code || '',
        name: initialEvent.name || '',
        venue: initialEvent.venue || '',
        category: initialEvent.category || 'conference',
        date_time: toLocalDateTimeInput(initialEvent.date_time),
        ticket_price: String(initialEvent.ticket_price ?? ''),
        seats_available: String(initialEvent.seats_available ?? ''),
        description: initialEvent.description || '',
        image_url: initialEvent.image_url || '',
        is_featured: Boolean(initialEvent.is_featured),
      });
    }
  }, [initialEvent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        date_time: new Date(form.date_time).toISOString(),
        ticket_price: Number(form.ticket_price).toFixed(2),
        seats_available: parseInt(form.seats_available, 10),
      };
      await onSave(payload, initialEvent?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
      className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-2xl w-full p-gutter-lg sm:p-gutter-xl shadow-xl my-auto">
        <div className="flex items-center justify-between pb-gutter-md border-b border-subtle-green-grey">
          <h2 id="event-form-title" className="font-headline text-headline-sm text-primary-text">
            {isEditing ? `Edit Event — ${initialEvent.event_code}` : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="p-gutter-xs rounded-full border border-subtle-green-grey text-secondary-text hover:bg-soft-mint"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Event Code *</span>
            <input
              required
              value={form.event_code}
              onChange={(e) => setForm({ ...form, event_code: e.target.value })}
              placeholder="e.g. PTS-2026"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Category *</span>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            >
              {categoryOptions.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Event Name *</span>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Pune Tech Summit 2026"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Venue *</span>
            <input
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="JW Marriott Convention, Pune"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Date & Time *</span>
            <input
              required
              type="datetime-local"
              value={form.date_time}
              onChange={(e) => setForm({ ...form, date_time: e.target.value })}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Ticket Price (₹) *</span>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.ticket_price}
              onChange={(e) => setForm({ ...form, ticket_price: e.target.value })}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Seats Available *</span>
            <input
              required
              type="number"
              min="0"
              step="1"
              value={form.seats_available}
              onChange={(e) => setForm({ ...form, seats_available: e.target.value })}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm tabular-nums"
            />
          </label>

          <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Banner Image URL (optional)</span>
            <input
              type="url"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="Leave blank to use Evently curated category artwork"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Description</span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief overview of speakers, artists, or venue highlights..."
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="sm:col-span-2 inline-flex items-center gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              className="rounded border-subtle-green-grey text-deep-forest-green focus:ring-deep-forest-green"
            />
            <span className="font-label text-label-md text-primary-text">
              Highlight as Featured Event
            </span>
          </label>

          {error && (
            <p role="alert" className="sm:col-span-2 text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
              {error}
            </p>
          )}

          <div className="sm:col-span-2 flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-subtle-green-grey px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-warm-ivory"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-sm font-label text-label-md hover:bg-dark-green disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
