import { api } from '../../../services/api';

/** Rating & Review System API — /api/feature2/reviews */
const BASE = '/feature2/reviews';
const qs = (o) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();

export const reviewsApi = {
  targets: (params = {}) => api.get(`${BASE}/targets?${qs(params)}`),
  top: (category, limit = 5) => api.get(`${BASE}/top?${qs({ category, limit })}`),
  forTarget: (targetType, targetId, params = {}) => api.get(`${BASE}/target/${targetType}/${targetId}?${qs(params)}`),
  mine: () => api.get(`${BASE}/my`),
  create: (body) => api.post(BASE, body),
  update: (id, body) => api.patch(`${BASE}/${id}`, body),
  remove: (id) => api.delete(`${BASE}/${id}`),
  helpful: (id) => api.post(`${BASE}/${id}/helpful`),
  report: (id, reason) => api.post(`${BASE}/${id}/report`, { reason }),
  // admin
  reported: () => api.get(`${BASE}/admin/reported`),
  moderate: (id, body) => api.patch(`${BASE}/${id}/moderate`, body)
};

export default reviewsApi;
