import { useState } from 'react';

export default function AddSeatsModal({ event, onClose, onAddSeats }) {
  const [seats, setSeats] = useState(50);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onAddSeats(event.id, parseInt(seats, 10));
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
      className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md"
    >
      <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-md w-full p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-label text-label-sm text-deep-forest-green">{event.event_code}</span>
            <h2 id="add-seats-title" className="font-headline text-headline-sm text-primary-text">
              Add Seats — {event.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close add seats dialog"
            onClick={onClose}
            className="p-gutter-xs rounded-full border border-subtle-green-grey text-secondary-text hover:bg-soft-mint"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-secondary-text tabular-nums">
          Currently available: <strong className="text-primary-text">{event.seats_available} seats</strong>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <div className="flex gap-gutter-sm">
            {[25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSeats(preset)}
                className={`flex-1 rounded-full py-gutter-xs font-label text-label-md border transition-colors ${
                  Number(seats) === preset
                    ? 'bg-deep-forest-green text-on-deep-forest-green border-deep-forest-green'
                    : 'bg-warm-ivory text-primary-text border-subtle-green-grey hover:bg-soft-mint'
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Seats to Add</span>
            <input
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
            />
          </label>

          {error && (
            <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-subtle-green-grey px-gutter-lg py-gutter-sm font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green disabled:opacity-60"
            >
              {submitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
