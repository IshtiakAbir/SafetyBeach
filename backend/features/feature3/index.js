import express from 'express';
import { protect } from '../../middleware/authMiddleware.js';

const router = express.Router();

/**
 * FEATURE 3 BACKEND API
 * Assigned Developer: Member 3
 * Git Branch: feature/member-3
 * Folder: backend/features/feature3
 * 
 * Rules:
 * - Implement your controllers, models, and routes inside backend/features/feature3/
 * - To protect private routes, apply the imported 'protect' middleware
 * - Do NOT modify other feature folders or common server.js
 */

router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature3',
    assignedMember: 'Member 3',
    gitBranch: 'feature/member-3',
    status: 'Ready for feature implementation',
    timestamp: new Date().toISOString()
  });
});

router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Hello from Feature 3 protected endpoint!',
    user: {
      id: req.user._id,
      name: req.user.name
    },
    data: []
  });
});

export default router;
