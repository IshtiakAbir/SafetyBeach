import { getNearbyFacilities } from '../services/nearbyFacilityService.js';

export const getFacilities = async (req, res) => {
    try {
        const { latitude, longitude, radiusKm } = req.query;

        if (
            typeof latitude !== 'string' ||
            typeof longitude !== 'string' ||
            !latitude.trim() ||
            !longitude.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Latitude and longitude are required'
            });
        }

        const facilities = await getNearbyFacilities({
            latitude: Number(latitude),
            longitude: Number(longitude),
            radiusKm
        });

        return res.json({
            success: true,
            total: facilities.length,
            data: facilities,
            message: facilities.length
                ? 'Nearby facility records found. Availability is not independently verified.'
                : 'No non-sample facility records found nearby.'
        });

    } catch (error) {

        if (error.message === 'Invalid coordinates') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        console.error(
            '[Navigation] Facility search failed:',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve nearby facilities'
        });
    }
};
