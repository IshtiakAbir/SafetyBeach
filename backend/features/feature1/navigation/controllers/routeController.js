import { calculateRoute } from '../services/routeService.js';

export const getDrivingRoute = async (req, res) => {

    try {
        const { origin, destination } = req.body || {};

        const route = await calculateRoute(
            origin,
            destination
        );

        res.set('Cache-Control', 'no-store');

        return res.json({
            success: true,
            data: route
        });

    } catch (error) {

        if (error.message === 'Invalid coordinates') {
            return res.status(400).json({
                success: false,
                message: 'Valid origin and destination coordinates are required'
            });
        }

        if (
            error.message === 'No valid driving route found' ||
            error.response?.data?.code === 'NoRoute'
        ) {
            return res.status(422).json({
                success: false,
                message: 'No driving route found between these locations'
            });
        }

        console.error(
            '[Navigation] Routing failed:',
            error.code || 'ROUTING_ERROR'
        );

        return res.status(503).json({
            success: false,
            message: 'Routing service is temporarily unavailable'
        });
    }
};
