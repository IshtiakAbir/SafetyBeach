import express from 'express';
import {
  getFavourites,
  addFavourite,
  removeFavourite,
  getFavouriteStatus,
} from '../controllers/favouriteController.js';
import { protect } from '../../../../middleware/authMiddleware.js';

const router = express.Router();

// All favourite routes require authentication
router.use(protect);

router.get('/', getFavourites);                          // GET  /api/feature1/favourites
router.post('/', addFavourite);                          // POST /api/feature1/favourites
router.get('/status/:locationId', getFavouriteStatus);   // GET  /api/feature1/favourites/status/:locationId
router.delete('/:locationId', removeFavourite);          // DELETE /api/feature1/favourites/:locationId

export default router;
