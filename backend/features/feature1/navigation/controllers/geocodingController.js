import { searchExternalLocations } from '../services/geocodingService.js';

export const getExternalLocations = async (req, res) => {
    try {
        const result = await searchExternalLocations(req.query.q);

        return res.json({
            success: true,
            provider: 'Nominatim',
            cached: result.cached,
            total: result.data.length,
            attribution: 'OpenStreetMap contributors',
            data: result.data
        });

    } catch (error) {

        if (
            error.message === 'Invalid search query' ||
            error.message === 'Search must contain 3 to 120 characters'
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        if (
            error.message === 'Search service is busy' ||
            error.response?.status === 429
        ) {
            res.set('Retry-After', '60');

            return res.status(429).json({
                success: false,
                message: 'Search service is busy. Please try again later.'
            });
        }

        console.error(
            '[Navigation] Geocoding failed:',
            error.code || 'GEOCODING_ERROR'
        );

        return res.status(503).json({
            success: false,
            message: 'External location search is temporarily unavailable'
        });
    }
};
