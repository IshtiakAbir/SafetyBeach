import express from 'express';
import { protect } from '../../../../middleware/authMiddleware.js';
import { getLocations } from '../controllers/navigationController.js';
import { getDrivingRoute } from '../controllers/routeController.js';
import { getFacilities } from '../controllers/facilityController.js';
import { getExternalLocations } from '../controllers/geocodingController.js';

const router = express.Router();

router.use(protect);

router.get('/locations', getLocations);
router.post('/route', getDrivingRoute);
router.get('/facilities', getFacilities);
router.get('/geocode', getExternalLocations);

export default router;
