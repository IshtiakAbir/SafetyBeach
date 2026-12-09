import express from 'express';
import weatherRoutes from './routes/weatherRoutes.js';
import sosRoutes from './sos/routes/sosRoutes.js';
import facilityRoutes from './facilities/routes/facilityRoutes.js';
import reviewRoutes from './reviews/routes/reviewRoutes.js';
import { startWeatherJob } from './services/weatherFetcher.js';
import { startResponderSeed } from './sos/services/responderService.js';
import { startFacilitySeed } from './facilities/services/facilitySeed.js';
import { startServiceSeed } from './reviews/services/serviceSeed.js';

const router = express.Router();

startWeatherJob();
startResponderSeed(); // sample lifeguard/police/ambulance posts (if empty)
startFacilitySeed();  // sample toilets/showers/water/first-aid per beach (if empty)
startServiceSeed();   // sample tourism services for reviews (if empty)

router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature2',
    assignedMember: 'Member 2',
    gitBranch: 'feature/member-2',
    status: 'Weather & Alerts · Emergency SOS · Beach Facility Status Tracker · Rating & Review — all active',
    endpoints: {
      weather: '/api/feature2/weather',
      alerts: '/api/feature2/alerts',
      subscribe: '/api/feature2/subscribe',
      sos: '/api/feature2/sos',
      nearbyResponders: '/api/feature2/sos/responders/nearby?lat=..&lng=..',
      responderConsole: '/api/feature2/sos/admin/requests',
      facilityBeaches: '/api/feature2/facilities/beaches',
      facilities: '/api/feature2/facilities?beach=laboni-beach&type=TOILET',
      nearestFacilities: '/api/feature2/facilities/nearest?lat=..&lng=..',
      reportFacility: '/api/feature2/facilities/:id/report',
      reviewTargets: '/api/feature2/reviews/targets',
      reviewsForTarget: '/api/feature2/reviews/target/:targetType/:targetId',
      topRated: '/api/feature2/reviews/top?category=Hotel'
    },
    timestamp: new Date().toISOString()
  });
});

router.use('/sos', sosRoutes);
router.use('/facilities', facilityRoutes);
router.use('/reviews', reviewRoutes);
router.use('/', weatherRoutes);

export default router;
