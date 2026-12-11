import { formatEventDate, formatPrice } from '../utils/formatters';

export default function DigitalTicketModal({ booking, onClose }) {
  if (!booking) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-ticket-title"
      className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md"
    >
      <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-md w-full overflow-hidden shadow-xl">
        <div className="bg-deep-forest-green text-on-deep-forest-green p-gutter-lg flex items-start justify-between">
          <div>
            <span className="font-label text-label-sm text-vibrant-lime uppercase tracking-wider">
              evently. Digital Pass
            </span>
            <h2 id="digital-ticket-title" className="font-headline text-headline-sm mt-1">
              {booking.event.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close ticket pass"
            onClick={onClose}
            className="p-gutter-xs rounded-full bg-dark-green text-pure-white hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-center bg-warm-ivory border border-dashed border-subtle-green-grey rounded-xl p-gutter-lg">
            <div className="flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[88px] text-deep-forest-green" aria-hidden="true">
                qr_code_2
              </span>
              <span className="font-label text-label-md text-primary-text tracking-widest tabular-nums">
                {booking.booking_reference}
              </span>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-gutter-md text-body-sm">
            <div>
              <dt className="font-label text-label-sm text-secondary-text">Date & Time</dt>
              <dd className="font-body text-primary-text tabular-nums">
                {formatEventDate(booking.event.date_time)}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-secondary-text">Venue</dt>
              <dd className="font-body text-primary-text">{booking.event.venue}</dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-secondary-text">Tickets</dt>
              <dd className="font-label text-label-md text-primary-text tabular-nums">
                {booking.tickets} × General Pass
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-secondary-text">Total Paid</dt>
              <dd className="font-label text-label-md text-deep-forest-green tabular-nums">
                {formatPrice(booking.total_price)}
              </dd>
            </div>
          </dl>

          <div className="flex gap-gutter-sm">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-full border border-subtle-green-grey py-gutter-sm font-label text-label-md text-primary-text hover:bg-soft-mint"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                download
              </span>
              <span>Print / Save</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full bg-deep-forest-green text-on-deep-forest-green py-gutter-sm font-label text-label-md hover:bg-dark-green"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
