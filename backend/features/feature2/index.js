import express from 'express';
import weatherRoutes from './routes/weatherRoutes.js';
import { startWeatherJob } from './services/weatherFetcher.js';

const router = express.Router();

startWeatherJob();

router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature2',
    assignedMember: 'Member 2',
    gitBranch: 'feature/member-2',
    status: 'Live Weather & Alerts active',
    timestamp: new Date().toISOString()
  });
});

router.use('/', weatherRoutes);

export default router;
