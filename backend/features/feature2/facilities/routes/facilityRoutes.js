import express from 'express';
import { protect } from '../../../../middleware/authMiddleware.js';
import * as c from '../controllers/facilityController.js';

/**
 * Beach Facility Availability & Status Tracker — mounted at /api/feature2/facilities
 * All routes need a logged-in user. Setting official status / adding facilities needs role "admin".
 */
const adminOnly = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ success: false, message: 'Staff/admin access only.' });

const router = express.Router();
router.use(protect);

// Static paths first (before /:id)
router.get('/beaches', c.listBeaches);
router.get('/nearest', c.nearestUsable);
router.get('/my-reports', c.myReports);
router.get('/admin/attention', adminOnly, c.needsAttention);

router.get('/', c.listFacilities);
router.post('/', adminOnly, c.createFacility);
router.get('/:id', c.getFacility);
router.patch('/:id', adminOnly, c.updateFacility);
router.post('/:id/report', c.reportStatus);
router.patch('/:id/status', adminOnly, c.setStatus);

export default router;
