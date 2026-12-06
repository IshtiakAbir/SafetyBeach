import api from '../../../services/api';

/**
 * Feature 3 Frontend API Client — Beach Safety Guide & Emergency Contacts
 */
export const fetchSafetyGuides = async ({ category = '', search = '' } = {}) => {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (search && search.trim()) params.set('search', search.trim());
  const query = params.toString();
  return api.get(`/feature3/safety-guides${query ? `?${query}` : ''}`);
};

export const fetchSafetyGuideById = async (id) => {
  return api.get(`/feature3/safety-guides/${encodeURIComponent(id)}`);
};

export const createSafetyGuide = async (payload) => {
  return api.post('/feature3/safety-guides', payload);
};

export const deleteSafetyGuide = async (id) => {
  return api.delete(`/feature3/safety-guides/${encodeURIComponent(id)}`);
};

export const fetchEmergencyContacts = async ({ category = '', search = '' } = {}) => {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (search && search.trim()) params.set('search', search.trim());
  const query = params.toString();
  return api.get(`/feature3/emergency-contacts${query ? `?${query}` : ''}`);
};

export const createEmergencyContact = async (payload) => {
  return api.post('/feature3/emergency-contacts', payload);
};

export const fetchChecklistProgress = async () => {
  return api.get('/feature3/checklist');
};

export const toggleChecklistTip = async (tipKey) => {
  return api.put('/feature3/checklist', { tipKey });
};
