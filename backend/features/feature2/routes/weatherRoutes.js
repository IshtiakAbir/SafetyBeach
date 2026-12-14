import express from 'express';
import * as c from '../controllers/weatherController.js';

const router = express.Router();

router.get('/weather', c.getAll);
router.post('/weather', c.create);
router.get('/weather/:location', c.getByLocation);
router.get('/alerts', c.getAlerts);
router.post('/subscribe', c.subscribe);

export default router;
