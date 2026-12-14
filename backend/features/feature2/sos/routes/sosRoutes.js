import express from 'express';
import { protect } from '../../../../middleware/authMiddleware.js';
import * as c from '../controllers/sosController.js';

/**
 * Emergency SOS & Location Sharing routes — mounted at /api/feature2/sos
 * Every route requires a logged-in user (JWT cookie via `protect`).
 * Routes under /admin also require role === 'admin' (responder console).
 */

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Responder/admin access only.' });
  }
  next();
};

const router = express.Router();
router.use(protect);

// ── Responder / admin console (static paths first, before /:id) ──
router.get('/admin/requests', adminOnly, c.adminListSOS);
router.get('/admin/responders', adminOnly, c.adminListResponders);
router.post('/admin/responders', adminOnly, c.adminCreateResponder);
router.patch('/admin/responders/:rid', adminOnly, c.adminUpdateResponder);

// ── Traveller ──
router.get('/responders/nearby', c.getNearbyResponders);
router.get('/active', c.getMyActiveSOS);
router.get('/my', c.getMySOSHistory);
router.post('/', c.createSOS);
router.get('/:id', c.getSOSById);
router.patch('/:id/location', c.updateSOSLocation);
router.patch('/:id/cancel', c.cancelSOS);

// ── Admin status update ──
router.patch('/:id/status', adminOnly, c.adminUpdateStatus);

export default router;
