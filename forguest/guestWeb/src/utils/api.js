// API utility for connecting guestWeb to the backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = localStorage.getItem('accessToken');

  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, config);

    let data;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const message = data?.message || data?.error || `HTTP error ${response.status}`;
      throw new ApiError(message, response.status, data);
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(error.message || 'Network error', 0, null);
  }
}

export const api = {
  // Auth endpoints
  auth: {
    login: (email, password) => request('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
    register: (userData) => request('/auth/register', {
      method: 'POST',
      body: userData,
    }),
    refresh: (refreshToken) => request('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    }),
    logout: (refreshToken) => request('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
    }),
    changePassword: (currentPassword, newPassword) => request('/auth/password', {
      method: 'PATCH',
      body: { currentPassword, newPassword },
    }),
    me: () => request('/auth/me'),
  },

  // Rooms/Reservations endpoints
  rooms: {
    getAll: () => request('/dashboard/rooms'),
    getBookings: () => request('/reservations'),
    getRoomById: (id) => request(`/dashboard/rooms/${id}`), // Will need backend endpoint
    createBooking: (data) => request('/reservations', {
      method: 'POST',
      body: data,
    }),
    checkIn: (id) => request(`/reservations/${id}/status`, {
      method: 'PATCH',
      body: { status: 'CHECKED_IN' },
    }),
    checkOut: (id, amount, paymentMethod) => request(`/reservations/${id}/status`, {
      method: 'PATCH',
      body: { status: 'CHECKED_OUT', amount, paymentMethod },
    }),
    cancel: (id) => request(`/reservations/${id}/status`, {
      method: 'PATCH',
      body: { status: 'CANCELED' },
    }),
  },

  // Guests endpoints
  guests: {
    getAll: () => request('/guests'),
    create: (data) => request('/guests', {
      method: 'POST',
      body: data,
    }),
    getOne: (id) => request(`/guests/${id}`),
    getMe: () => request('/guests/me'),
    updateMe: (data) => request('/guests/me', {
      method: 'PUT',
      body: data,
    }),
    update: (id, data) => request(`/guests/${id}`, {
      method: 'PUT',
      body: data,
    }),
    delete: (id) => request(`/guests/${id}`, {
      method: 'DELETE',
    }),
    getHistory: (id) => request(`/guests/${id}/history`),
  },

  // Invoices/Billing endpoints
  billing: {
    getAll: () => request('/invoices'),
    getTransactions: (invoiceId) => request(`/invoices/${invoiceId}/transactions`),
    recordPayment: (invoiceId, data) => request(`/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: data,
    }),
    simulatePayment: (invoiceId, transactionId, status) => request(`/invoices/${invoiceId}/payments/${transactionId}/simulate`, {
      method: 'PATCH',
      body: { status },
    }),
    refund: (invoiceId, transactionId, amount) => request(`/invoices/${invoiceId}/payments/${transactionId}/refund`, {
      method: 'POST',
      body: { amount },
    }),
  },

  // Dashboard/Reports (if needed)
  dashboard: {
    getStats: () => request('/dashboard/stats'),
    getRooms: () => request('/dashboard/rooms'),
    getRoomTypes: () => request('/dashboard/room-types'),
  },
};

export { ApiError };