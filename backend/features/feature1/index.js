import express from 'express';
import { protect } from '../../middleware/authMiddleware.js';
import favouriteRoutes from './favourites/routes/favouriteRoutes.js';

const router = express.Router();

/**
 * FEATURE 1 BACKEND API — Member 1 (Team Leader)
 *
 * Implemented sub-features:
 *   - Favourites: /api/feature1/favourites  (GET, POST, DELETE, status check)
 *
 * Future sub-features (not yet implemented):
 *   - Weather & Safety: /api/feature1/weather
 *   - Map Navigation:   /api/feature1/navigation
 *   - Surfing:          /api/feature1/surfing
 */

// Public status endpoint
router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature1',
    module: 'Favourite Beaches & Tourist Locations',
    endpoints: {
      favourites: '/api/feature1/favourites',
      locations: '/api/locations',
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount favourites sub-router
router.use('/favourites', favouriteRoutes);

export default router;
