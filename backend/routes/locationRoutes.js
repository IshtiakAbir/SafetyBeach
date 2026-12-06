import express from 'express';
import { getLocations, getLocationById } from '../controllers/locationController.js';

const router = express.Router();

// Public location catalogue endpoints — reusable by all 4 team members
router.get('/', getLocations);           // GET /api/locations
router.get('/:id', getLocationById);     // GET /api/locations/:id

export default router;
