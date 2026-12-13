import express from 'express';
import favouriteRoutes from './favourites/routes/favouriteRoutes.js';
import weatherSafetyRoutes from './weatherSafety/routes/weatherSafetyRoutes.js';
import navigationRoutes from './navigation/routes/navigationRoutes.js';

const router = express.Router();

router.get('/status', (req, res) => {
    res.json({
        success: true,
        feature: 'feature1',
        module: 'Favourite Beaches, Weather Safety & Navigation',
        endpoints: {
            favourites: '/api/feature1/favourites',
            locations: '/api/locations',
            weatherSafety: '/api/feature1/weather',
            assessment: '/api/feature1/weather/assessment',
            navigation: '/api/feature1/navigation/locations'
        },
        timestamp: new Date().toISOString()
    });
});

router.use('/favourites', favouriteRoutes);
router.use('/weather', weatherSafetyRoutes);
router.use('/navigation', navigationRoutes);

export default router;
