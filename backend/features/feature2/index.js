import express from 'express';
import weatherRoutes from './routes/weatherRoutes.js';
import sosRoutes from './sos/routes/sosRoutes.js';
import { startWeatherJob } from './services/weatherFetcher.js';
import { startResponderSeed } from './sos/services/responderService.js';

const router = express.Router();

startWeatherJob();
startResponderSeed(); // seeds sample lifeguard/police/ambulance posts if the collection is empty

router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature2',
    assignedMember: 'Member 2',
    gitBranch: 'feature/member-2',
    status: 'Live Weather & Alerts active · Emergency SOS & Location Sharing active',
    endpoints: {
      weather: '/api/feature2/weather',
      alerts: '/api/feature2/alerts',
      subscribe: '/api/feature2/subscribe',
      sos: '/api/feature2/sos',
      nearbyResponders: '/api/feature2/sos/responders/nearby?lat=..&lng=..',
      responderConsole: '/api/feature2/sos/admin/requests'
    },
    timestamp: new Date().toISOString()
  });
});

router.use('/sos', sosRoutes);
router.use('/', weatherRoutes);

export default router;
