import { api } from '../../../services/api';

/** Beach Facility Availability & Status Tracker API — /api/feature2/facilities */
const BASE = '/feature2/facilities';
const qs = (o) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)).toString();

export const facilityApi = {
  beaches: () => api.get(`${BASE}/beaches`),
  list: (params = {}) => api.get(`${BASE}?${qs(params)}`),
  nearest: ({ lat, lng, type }) => api.get(`${BASE}/nearest?${qs({ lat, lng, type })}`),
  get: (id) => api.get(`${BASE}/${id}`),
  report: (id, body) => api.post(`${BASE}/${id}/report`, body),
  myReports: () => api.get(`${BASE}/my-reports`),
  // staff / admin
  setStatus: (id, body) => api.patch(`${BASE}/${id}/status`, body),
  attention: () => api.get(`${BASE}/admin/attention`)
};

export default facilityApi;
