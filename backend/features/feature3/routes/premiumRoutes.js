import express from 'express';
import { protect } from '../../../middleware/authMiddleware.js';
import { requirePremium } from '../services/membershipService.js';
import {
  getPlans,
  getMyMembership,
  purchaseMembership,
  createBkashCheckout,
  bkashCallback,
  updatePreferences,
  toggleAutoRenew,
  cancelMembership,
  getRecommendations,
  getDeals,
  getServiceRequests,
  createServiceRequest,
  cancelServiceRequest
} from '../controllers/premiumMembershipController.js';

/**
 * Module 4 — Premium Membership System routes
 * Mounted at /api/feature3
 */
const router = express.Router();

router.get('/premium/plans', getPlans);
router.get('/premium/me', protect, getMyMembership);
router.post('/premium/subscribe', protect, purchaseMembership); // demo card / Nagad
router.post('/premium/bkash/checkout', protect, createBkashCheckout); // real bKash gateway
router.get('/premium/bkash/callback', bkashCallback); // bKash redirects the browser here
router.patch('/premium/me/preferences', protect, requirePremium, updatePreferences);
router.patch('/premium/me/auto-renew', protect, requirePremium, toggleAutoRenew);
router.post('/premium/me/cancel', protect, requirePremium, cancelMembership);

// Exclusive benefits
router.get('/premium/recommendations', protect, getRecommendations); // full for members, preview for others
router.get('/premium/deals', protect, getDeals); // locked preview for non-members
router.get('/premium/services/requests', protect, requirePremium, getServiceRequests);
router.post('/premium/services/requests', protect, requirePremium, createServiceRequest);
router.patch('/premium/services/requests/:id/cancel', protect, cancelServiceRequest);

export default router;
