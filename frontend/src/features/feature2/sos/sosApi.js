import { api } from '../../../services/api';

/**
 * Emergency SOS API — wraps the shared api client (sends the JWT cookie).
 * Base: /api/feature2/sos
 */
const BASE = '/feature2/sos';

export const sosApi = {
  // Traveller
  send: (payload) => api.post(BASE, payload),
  getActive: () => api.get(`${BASE}/active`),
  getHistory: () => api.get(`${BASE}/my`),
  getById: (id) => api.get(`${BASE}/${id}`),
  updateLocation: (id, { lat, lng, accuracy }) => api.patch(`${BASE}/${id}/location`, { lat, lng, accuracy }),
  cancel: (id, reason) => api.patch(`${BASE}/${id}/cancel`, { reason }),
  nearbyResponders: ({ lat, lng, radiusKm = 25 }) =>
    api.get(`${BASE}/responders/nearby?lat=${lat}&lng=${lng}&radiusKm=${radiusKm}`),

  // Responder console (admin)
  adminList: (status = 'active') => api.get(`${BASE}/admin/requests?status=${encodeURIComponent(status)}`),
  adminUpdateStatus: (id, body) => api.patch(`${BASE}/${id}/status`, body),
  adminResponders: () => api.get(`${BASE}/admin/responders`),
  adminUpdateResponder: (rid, body) => api.patch(`${BASE}/admin/responders/${rid}`, body)
};

export default sosApi;
