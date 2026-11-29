import express from 'express';
import mongoose from 'mongoose';
import { protect } from '../../middleware/authMiddleware.js';
import safetyRoutes from './routes/safetyRoutes.js';
import { ensureSafetyDataSeeded } from './seed/seedSafetyData.js';

const router = express.Router();

/**
 * FEATURE 3 BACKEND API — Beach Safety Guide & Emergency Contacts
 * Assigned Developer: Member 3
 * Git Branch: feature/member-3
 * Folder: backend/features/feature3
 */

// Seed default safety guides & emergency contacts once MongoDB connects
mongoose.connection.once('open', () => {
  ensureSafetyDataSeeded().catch((err) => {
    console.error('⚠️ [Feature 3 Startup Seed Warning]:', err.message);
  });
});

// Mount Beach Safety Guide routes
router.use('/', safetyRoutes);

// Legacy compatibility endpoint
router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Beach Safety Guide API is active for authenticated user.',
    user: {
      id: req.user._id,
      name: req.user.name
    }
  });
});

export default router;
