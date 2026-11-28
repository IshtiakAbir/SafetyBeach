import express from 'express';
import { protect } from '../../middleware/authMiddleware.js';

const router = express.Router();

/**
 * FEATURE 2 BACKEND API
 * Assigned Developer: Member 2
 * Git Branch: feature/member-2
 * Folder: backend/features/feature2
 * 
 * Rules:
 * - Implement your controllers, models, and routes inside backend/features/feature2/
 * - To protect private routes, apply the imported 'protect' middleware
 * - Do NOT modify other feature folders or common server.js
 */

router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature2',
    assignedMember: 'Member 2',
    gitBranch: 'feature/member-2',
    status: 'Ready for feature implementation',
    timestamp: new Date().toISOString()
  });
});

router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Hello from Feature 2 protected endpoint!',
    user: {
      id: req.user._id,
      name: req.user.name
    },
    data: []
  });
});

export default router;
