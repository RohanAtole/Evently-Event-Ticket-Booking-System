const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function extractErrorMessage(data, fallback = 'Something went wrong.') {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  const messages = [];
  for (const [field, value] of Object.entries(data)) {
    if (Array.isArray(value)) {
      messages.push(`${field}: ${value.join(', ')}`);
    } else if (typeof value === 'string') {
      messages.push(`${field}: ${value}`);
    }
  }
  return messages.length > 0 ? messages.join(' | ') : fallback;
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token ?? localStorage.getItem('evently_access_token');
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(extractErrorMessage(data, `Request failed (${response.status})`));
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, token: '' }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, token: '' }),
  me: (token) => request('/auth/me', { token }),
  updateProfile: (payload) => request('/auth/me', { method: 'PATCH', body: payload }),
  changePassword: (payload) => request('/auth/change-password', { method: 'POST', body: payload }),
  listUsers: () => request('/auth/users'),
  toggleUserStatus: (id) => request(`/auth/users/${id}/toggle-status`, { method: 'POST' }),
};

export const categoriesApi = {
  list: () => request('/categories'),
  create: (payload) => request('/categories', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/categories/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
};

export const eventsApi = {
  list: ({ includePast = false } = {}) =>
    request(`/events${includePast ? '?include_past=true' : ''}`),
  getById: (id) => request(`/events/${id}`),
  search: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        query.set(key, String(value).trim());
      }
    });
    const qs = query.toString();
    return request(`/events/search${qs ? `?${qs}` : ''}`);
  },
  analytics: () => request('/events/analytics'),
  create: (payload) => request('/events', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/events/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) => request(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id, tickets) => request(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
};

export const bookingsApi = {
  myBookings: () => request('/bookings/me'),
  allBookings: (eventId = '') =>
    request(`/bookings/all${eventId ? `?event_id=${encodeURIComponent(eventId)}` : ''}`),
  cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
  checkIn: (bookingReference) =>
    request('/bookings/check-in', {
      method: 'POST',
      body: { booking_reference: bookingReference },
    }),
  createPaymentOrder: (eventId, tickets) =>
    request('/bookings/payment/create-order', {
      method: 'POST',
      body: { event_id: eventId, tickets },
    }),
  verifyPayment: (payload) =>
    request('/bookings/payment/verify', {
      method: 'POST',
      body: payload,
    }),
};
