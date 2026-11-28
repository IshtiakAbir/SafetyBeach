import express from 'express';
import { protect } from '../../middleware/authMiddleware.js';

const router = express.Router();

/**
 * FEATURE 1 BACKEND API
 * Assigned Developer: Member 1 — Team Leader
 * Git Branch: feature/member-1
 * Folder: backend/features/feature1
 * 
 * Rules:
 * - Implement your controllers, models, and routes inside backend/features/feature1/
 * - To protect private routes, apply the imported 'protect' middleware
 * - Do NOT modify other feature folders or common server.js
 */

// Public info endpoint for feature 1
router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature1',
    assignedMember: 'Member 1 — Team Leader',
    gitBranch: 'feature/member-1',
    status: 'Ready for feature implementation',
    timestamp: new Date().toISOString()
  });
});

// Protected example endpoint
router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Hello from Feature 1 protected endpoint!',
    user: {
      id: req.user._id,
      name: req.user.name
    },
    data: []
  });
});

export default router;
