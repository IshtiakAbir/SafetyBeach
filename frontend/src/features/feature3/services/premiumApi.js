import api from '../../../services/api';

/**
 * Feature 3 — Module 4 Frontend API Client: Premium Membership System
 */
export const fetchPremiumPlans = () => api.get('/feature3/premium/plans');

export const fetchMyMembership = () => api.get('/feature3/premium/me');

/** Demo purchase (card / Nagad — simulated, no money moves). */
export const purchaseMembership = (payload) => api.post('/feature3/premium/subscribe', payload);

/** Real bKash payment: returns { bkashURL } — redirect the browser there. */
export const startBkashCheckout = (payload) => api.post('/feature3/premium/bkash/checkout', payload);

export const updateMembershipPreferences = (prefs) => api.patch('/feature3/premium/me/preferences', prefs);

export const toggleMembershipAutoRenew = () => api.patch('/feature3/premium/me/auto-renew', {});

export const cancelMembership = () => api.post('/feature3/premium/me/cancel', {});

export const fetchRecommendations = ({ interests = [], budget = '', travelStyle = '' } = {}) => {
  const params = new URLSearchParams();
  if (interests.length) params.set('interests', interests.join(','));
  if (budget) params.set('budget', budget);
  if (travelStyle) params.set('travelStyle', travelStyle);
  const q = params.toString();
  return api.get(`/feature3/premium/recommendations${q ? `?${q}` : ''}`);
};

export const fetchPremiumDeals = (category = 'all') =>
  api.get(`/feature3/premium/deals${category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}`);

export const fetchServiceRequests = () => api.get('/feature3/premium/services/requests');

export const createServiceRequest = (payload) => api.post('/feature3/premium/services/requests', payload);

export const cancelServiceRequest = (id) =>
  api.patch(`/feature3/premium/services/requests/${encodeURIComponent(id)}/cancel`, {});
