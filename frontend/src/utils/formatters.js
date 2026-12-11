export const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'conference', label: 'Conference' },
  { value: 'concert', label: 'Concert' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'festival', label: 'Festival' },
];

const FALLBACK_IMAGES = {
  conference: '/art/conference.svg',
  concert: '/art/concert.svg',
  sports: '/art/sports.svg',
  theatre: '/art/theatre.svg',
  workshop: '/art/workshop.svg',
  festival: '/art/festival.svg',
};

export function getEventImage(event) {
  if (event?.image_url) return event.image_url;
  const key = (event?.category || '').toLowerCase();
  return FALLBACK_IMAGES[key] || FALLBACK_IMAGES.conference;
}

export function formatEventDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatPrice(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function isEventBookable(event) {
  if (!event) return false;
  const started = new Date(event.date_time) <= new Date();
  return !started && Number(event.seats_available) > 0;
}

export function capitalizeCategory(category) {
  if (!category) return 'Event';
  return category.charAt(0).toUpperCase() + category.slice(1);
}
