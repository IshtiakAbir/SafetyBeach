import express from 'express';
import { protect } from '../../../middleware/authMiddleware.js';
import {
  getTravelPoints,
  createTravelPoint,
  calculateTravelDistance,
  calculateMultiStopTrip,
  getNearbyFacilities,
  getSavedRoutes,
  saveRouteCalculation,
  toggleSavedRouteFavorite,
  deleteSavedRoute
} from '../controllers/travelCalculatorController.js';

const router = express.Router();

// Beach points & nearby tourist facilities
router.get('/travel/points', getTravelPoints);
router.post('/travel/points', protect, createTravelPoint);

// Travel Distance & Journey Time Calculations
router.post('/travel/calculate', calculateTravelDistance);
router.post('/travel/multi-stop', calculateMultiStopTrip);
router.get('/travel/nearby/:pointId', getNearbyFacilities);

// Saved Route History (MongoDB per-user persistence)
router.get('/travel/history', protect, getSavedRoutes);
router.post('/travel/history', protect, saveRouteCalculation);
router.patch('/travel/history/:id/favorite', protect, toggleSavedRouteFavorite);
router.delete('/travel/history/:id', protect, deleteSavedRoute);

export default router;
