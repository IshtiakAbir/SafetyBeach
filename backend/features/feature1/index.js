import express from 'express';
import favouriteRoutes from './favourites/routes/favouriteRoutes.js';
import weatherSafetyRoutes from './weatherSafety/routes/weatherSafetyRoutes.js';
import navigationRoutes from './navigation/routes/navigationRoutes.js';
import surfingRoutes from './surfing/routes/surfingRoutes.js';

const router = express.Router();

router.get('/status', (req, res) => {
    res.json({
        success: true,
        feature: 'feature1',
        module: 'Favourite Beaches, Weather Safety, Navigation & Surfing Forecasts',
        endpoints: {
            favourites: '/api/feature1/favourites',
            locations: '/api/locations',
            weatherSafety: '/api/feature1/weather',
            assessment: '/api/feature1/weather/assessment',
            navigation: '/api/feature1/navigation/locations',
            surfing: '/api/feature1/surfing/beaches'
        },
        timestamp: new Date().toISOString()
    });
});

router.use('/favourites', favouriteRoutes);
router.use('/weather', weatherSafetyRoutes);
router.use('/navigation', navigationRoutes);
router.use('/surfing', surfingRoutes);

export default router;
