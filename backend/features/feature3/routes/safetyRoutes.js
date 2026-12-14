import express from 'express';
import { protect } from '../../../middleware/authMiddleware.js';
import {
  getStatus,
  getSafetyGuides,
  getSafetyGuideById,
  createSafetyGuide,
  deleteSafetyGuide,
  getEmergencyContacts,
  createEmergencyContact,
  getChecklistProgress,
  updateChecklistProgress
} from '../controllers/safetyGuideController.js';

const router = express.Router();

router.get('/status', getStatus);

// Beach Safety Guides endpoints
router.get('/safety-guides', getSafetyGuides);
router.get('/safety-guides/:id', getSafetyGuideById);
router.post('/safety-guides', protect, createSafetyGuide);
router.delete('/safety-guides/:id', protect, deleteSafetyGuide);

// Emergency Contacts & Rescue Hotlines endpoints
router.get('/emergency-contacts', getEmergencyContacts);
router.post('/emergency-contacts', protect, createEmergencyContact);

// User Pre-Visit Readiness Checklist endpoints
router.get('/checklist', protect, getChecklistProgress);
router.put('/checklist', protect, updateChecklistProgress);

export default router;
