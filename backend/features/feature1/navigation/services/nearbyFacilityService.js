import BeachFacility from '../../../feature2/facilities/models/BeachFacility.js';

export const getNearbyFacilities = async ({
    latitude,
    longitude,
    radiusKm = 5
}) => {

    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        throw new Error('Invalid coordinates');
    }

    const radius = Math.min(
        20,
        Math.max(1, Number(radiusKm) || 5)
    );

    const facilities = await BeachFacility.aggregate([
        {
            $geoNear: {
                near: {
                    type: 'Point',
                    coordinates: [longitude, latitude]
                },
                key: 'location',
                distanceField: 'distanceMeters',
                maxDistance: radius * 1000,
                spherical: true,
                query: {
                    isActive: true,
                    isSample: false
                }
            }
        },
        {
            $limit: 50
        },
        {
            $project: {
                name: 1,
                type: 1,
                beachName: 1,
                landmark: 1,
                location: 1,
                status: 1,
                statusSource: 1,
                statusUpdatedAt: 1,
                distanceMeters: 1,
                managedBy: 1
            }
        }
    ]);

    return facilities.map(facility => ({
        id: String(facility._id),
        name: facility.name,
        type: facility.type,
        beachName: facility.beachName,
        landmark: facility.landmark,
        latitude: facility.location.coordinates[1],
        longitude: facility.location.coordinates[0],
        distanceKm: Number(
            (facility.distanceMeters / 1000).toFixed(2)
        ),
        reportedStatus: facility.status,
        statusSource: facility.statusSource,
        statusUpdatedAt: facility.statusUpdatedAt,
        managedBy: facility.managedBy,
        independentlyVerified: false,
        source: 'SafetyBeach facility records'
    }));
};
