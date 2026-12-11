import {
  capitalizeCategory,
  formatEventDate,
  formatPrice,
  getEventImage,
  isEventBookable,
} from '../utils/formatters';

export default function EventCard({ event, onBook, onViewDetails, featured = false }) {
  const started = new Date(event.date_time) <= new Date();
  const soldOut = Number(event.seats_available) <= 0;
  const bookable = isEventBookable(event);

  const disabledLabel = started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book';

  return (
    <article
      className={`bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 flex ${
        featured ? 'flex-col sm:flex-row' : 'flex-col'
      }`}
    >
      <div className={`relative bg-soft-mint ${featured ? 'sm:w-5/12 min-h-[210px]' : 'h-48'}`}>
        <img
          src={getEventImage(event)}
          alt={event.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-gutter-xs">
          {event.is_featured && (
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
              Featured
            </span>
          )}
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-pure-white/95 text-primary-text font-label text-label-sm border border-subtle-green-grey">
            {capitalizeCategory(event.category)}
          </span>
        </div>
        {(soldOut || started) && (
          <span className="absolute bottom-3 left-3 inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-primary-text/85 text-pure-white font-label text-label-sm">
            {started ? 'Started' : 'Sold Out'}
          </span>
        )}
      </div>

      <div className={`p-gutter-lg flex flex-col justify-between gap-gutter-md flex-1 ${featured ? 'sm:w-7/12' : ''}`}>
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-deep-forest-green tabular-nums">
              {event.event_code}
            </span>
            <span
              className={`font-label text-label-sm tabular-nums ${
                soldOut ? 'text-light-error' : 'text-secondary-text'
              }`}
            >
              {soldOut ? '0 seats left' : `${event.seats_available} seats left`}
            </span>
          </div>

          <h3 className="font-headline text-headline-sm text-primary-text">{event.name}</h3>

          <p className="font-body text-body-sm text-secondary-text tabular-nums flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-label-lg shrink-0" aria-hidden="true">
              calendar_today
            </span>
            <span>{formatEventDate(event.date_time)}</span>
          </p>

          <p className="font-body text-body-sm text-secondary-text flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-label-lg shrink-0" aria-hidden="true">
              location_on
            </span>
            <span>{event.venue}</span>
          </p>

          {event.description && (
            <p className="font-body text-body-sm text-secondary-text line-clamp-2 pt-gutter-xs">
              {event.description}
            </p>
          )}
        </div>

        <div className="pt-gutter-md border-t border-subtle-green-grey flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-secondary-text">Ticket price</span>
            <span className="font-title text-title-lg text-primary-text tabular-nums">
              {formatPrice(event.ticket_price)}
            </span>
          </div>

          <div className="flex items-center gap-gutter-xs">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(event)}
                className="rounded-full border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-sm font-label text-label-sm text-primary-text hover:bg-soft-mint transition-colors"
              >
                Details
              </button>
            )}
            <button
              type="button"
              disabled={!bookable}
              onClick={() => onBook(event)}
              className={`inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-lg py-gutter-sm font-label text-label-md transition-colors ${
                bookable
                  ? 'bg-deep-forest-green text-on-deep-forest-green hover:bg-dark-green'
                  : 'bg-subtle-green-grey text-secondary-text cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {bookable ? 'confirmation_number' : 'block'}
              </span>
              <span>{disabledLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
