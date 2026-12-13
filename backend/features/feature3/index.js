import express from 'express';
import mongoose from 'mongoose';
import { protect } from '../../middleware/authMiddleware.js';
import safetyRoutes from './routes/safetyRoutes.js';
import travelRoutes from './routes/travelRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import premiumRoutes from './routes/premiumRoutes.js';
import { ensureSafetyDataSeeded } from './seed/seedSafetyData.js';
import { ensureTravelDataSeeded } from './seed/seedTravelData.js';

const router = express.Router();

/**
 * FEATURE 3 BACKEND API — Beach Safety Guide, Travel Distance/Journey Time Calculator,
 *                          Vehicle Booking System & Premium Membership System
 * Assigned Developer: Member 3 (Tanha Zaman)
 * Git Branch: feature/member-3
 * Folder: backend/features/feature3
 */

const seedFeature3 = () => {
  ensureSafetyDataSeeded().catch((err) => {
    console.error('⚠️ [Feature 3 Startup Seed Warning]:', err.message);
  });
  ensureTravelDataSeeded().catch((err) => {
    console.error('⚠️ [Feature 3 Travel Seed Warning]:', err.message);
  });
};

if (mongoose.connection.readyState === 1) {
  seedFeature3();
} else {
  mongoose.connection.once('open', seedFeature3);
}

// Mount Module 1 (Beach Safety Guide) & Module 2 (Travel Distance & Journey Time Calculator) routes
router.use('/', safetyRoutes);
router.use('/', travelRoutes);

// Mount Module 3 (Vehicle Booking System) & Module 4 (Premium Membership System) routes
router.use('/', vehicleRoutes);
router.use('/', premiumRoutes);

// Legacy compatibility endpoint
router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Feature 3 (Safety Guide & Travel Calculator) API is active for authenticated user.',
    user: {
      id: req.user._id,
      name: req.user.name
    }
  });
});

export default router;
