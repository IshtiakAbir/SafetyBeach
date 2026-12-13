import api from '../../../services/api';

/**
 * Feature 3 — Module 3 Frontend API Client: Vehicle Booking System
 */
export const fetchVehicleTypes = () => api.get('/feature3/vehicles/types');

export const fetchBookingLocations = () => api.get('/feature3/vehicles/locations');

/** Gets OSRM-powered route + fare quotes for all vehicles valid on the route. */
export const fetchFareQuote = (payload) => api.post('/feature3/vehicles/quote', payload);

export const createVehicleBooking = (payload) => api.post('/feature3/vehicles/bookings', payload);

export const fetchMyBookings = (status = 'all') =>
  api.get(`/feature3/vehicles/bookings${status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : ''}`);

export const fetchBookingById = (id) => api.get(`/feature3/vehicles/bookings/${encodeURIComponent(id)}`);

export const cancelVehicleBooking = (id, reason = '') =>
  api.patch(`/feature3/vehicles/bookings/${encodeURIComponent(id)}/cancel`, { reason });
