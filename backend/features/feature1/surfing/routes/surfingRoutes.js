import express from 'express';

import {
    protect
} from '../../../../middleware/authMiddleware.js';

import {
    getBeaches,
    getForecast
} from '../controllers/surfingController.js';

const router = express.Router();

router.use(protect);

router.get('/beaches', getBeaches);

router.get('/forecast/:beachId', getForecast);

export default router;
