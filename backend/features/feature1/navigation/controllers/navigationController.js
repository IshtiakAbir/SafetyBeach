import { searchLocations } from '../services/locationSearchService.js';

export const getLocations = async (req, res) => {
    try {
        const locations = await searchLocations({
            query: req.query.q,
            category: req.query.category,
            limit: req.query.limit
        });

        return res.json({
            success: true,
            total: locations.length,
            data: locations
        });

    } catch (error) {
        if (error.message === 'Invalid location category') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        console.error('[Navigation] Location search failed:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to search locations'
        });
    }
};
