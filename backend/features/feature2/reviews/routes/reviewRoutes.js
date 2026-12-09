import express from 'express';
import { protect } from '../../../../middleware/authMiddleware.js';
import * as c from '../controllers/reviewController.js';

/**
 * Rating & Review System routes — mounted at /api/feature2/reviews
 * All routes need a logged-in user; /admin and /:id/moderate need role "admin".
 */
const adminOnly = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ success: false, message: 'Admin access only.' });

const router = express.Router();
router.use(protect);

// Static paths first (before /:id)
router.get('/targets', c.listTargets);
router.get('/top', c.topRated);
router.get('/my', c.myReviews);
router.get('/services', c.listServices);
router.post('/services', adminOnly, c.createService);
router.get('/target/:targetType/:targetId', c.getTargetReviews);
router.get('/admin/reported', adminOnly, c.adminReported);

router.post('/', c.createReview);
router.patch('/:id', c.updateReview);
router.delete('/:id', c.deleteReview);
router.post('/:id/helpful', c.toggleHelpful);
router.post('/:id/report', c.reportReview);
router.patch('/:id/moderate', adminOnly, c.adminModerate);

export default router;
