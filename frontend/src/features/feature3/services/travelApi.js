import api from '../../../services/api';

/**
 * Feature 3 Frontend API Client — Travel Distance & Journey Time Calculator
 */
export const fetchTravelPoints = async ({ category = 'all', search = '' } = {}) => {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (search && search.trim()) params.set('search', search.trim());
  const query = params.toString();
  return api.get(`/feature3/travel/points${query ? `?${query}` : ''}`);
};

export const createTravelPoint = async (payload) => {
  return api.post('/feature3/travel/points', payload);
};

export const calculateTravelDistance = async (payload) => {
  return api.post('/feature3/travel/calculate', payload);
};

export const calculateMultiStopTrip = async (payload) => {
  return api.post('/feature3/travel/multi-stop', payload);
};

export const fetchNearbyFacilities = async (pointId, { category = 'all', maxDistanceKm = 30 } = {}) => {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (maxDistanceKm) params.set('maxDistanceKm', String(maxDistanceKm));
  const query = params.toString();
  return api.get(`/feature3/travel/nearby/${encodeURIComponent(pointId)}${query ? `?${query}` : ''}`);
};

export const fetchSavedRoutes = async (favoritesOnly = false) => {
  const query = favoritesOnly ? '?favoritesOnly=true' : '';
  return api.get(`/feature3/travel/history${query}`);
};

export const saveRouteToHistory = async (payload) => {
  return api.post('/feature3/travel/history', payload);
};

export const toggleSavedRouteFavorite = async (id) => {
  return api.patch(`/feature3/travel/history/${encodeURIComponent(id)}/favorite`, {});
};

export const deleteSavedRoute = async (id) => {
  return api.delete(`/feature3/travel/history/${encodeURIComponent(id)}`);
};
