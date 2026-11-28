import express from 'express';
import { protect } from '../../middleware/authMiddleware.js';

const router = express.Router();

/**
 * FEATURE 4 BACKEND API
 * Assigned Developer: Member 4
 * Git Branch: feature/member-4
 * Folder: backend/features/feature4
 * 
 * Rules:
 * - Implement your controllers, models, and routes inside backend/features/feature4/
 * - To protect private routes, apply the imported 'protect' middleware
 * - Do NOT modify other feature folders or common server.js
 */

router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature4',
    assignedMember: 'Member 4',
    gitBranch: 'feature/member-4',
    status: 'Ready for feature implementation',
    timestamp: new Date().toISOString()
  });
});

router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Hello from Feature 4 protected endpoint!',
    user: {
      id: req.user._id,
      name: req.user.name
    },
    data: []
  });
});

export default router;
