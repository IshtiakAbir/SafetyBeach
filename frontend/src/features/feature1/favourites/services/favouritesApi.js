/**
 * Favourites API Service — Member 1 (Feature 1)
 * Wraps all /api/feature1/favourites and /api/locations calls.
 */

import { api } from '../../../../services/api.js';

// ─── Location Catalogue ────────────────────────────────────────────────────────

export const fetchLocations = ({ category, search, sort, page = 1, limit = 20 } = {}) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);
  params.set('page', String(page));
  params.set('limit', String(limit));
  return api.get(`/locations?${params.toString()}`);
};

export const fetchLocationById = (id) => api.get(`/locations/${id}`);

// ─── Favourites ────────────────────────────────────────────────────────────────

export const fetchFavourites = ({ category, search } = {}) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  return api.get(`/feature1/favourites?${params.toString()}`);
};

export const addFavourite = (locationId) =>
  api.post('/feature1/favourites', { locationId });

export const removeFavourite = (locationId) =>
  api.delete(`/feature1/favourites/${locationId}`);

export const fetchFavouriteStatus = (locationId) =>
  api.get(`/feature1/favourites/status/${locationId}`);
