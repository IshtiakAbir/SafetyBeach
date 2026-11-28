import express from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser
} from './authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public auth routes
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);

// Protected auth route
router.get('/me', protect, getCurrentUser);

export default router;
