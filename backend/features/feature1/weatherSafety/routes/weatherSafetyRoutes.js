import express from 'express';

import {
    getWeatherSafety
} from '../controllers/weatherSafetyController.js';

import {
    getAssessment
} from '../controllers/assessmentController.js';

const router = express.Router();

router.get('/assessment', getAssessment);

router.get('/', getWeatherSafety);

export default router;