import Location from '../../../../models/Location.js';

export async function getBeachLocations() {
    const locations = await Location.find({
        category: 'Beach',
        isActive: true,
        latitude: { $type: 'number', $gte: -90, $lte: 90 },
        longitude: { $type: 'number', $gte: -180, $lte: 180 }
    })
        .select('name slug district address latitude longitude')
        .sort({ name: 1 })
        .lean();

    return locations.map(location => ({
        id: String(location._id),
        name: location.name,
        slug: location.slug,
        district: location.district,
        address: location.address,
        latitude: location.latitude,
        longitude: location.longitude,
        source: 'SafetyBeach location catalogue'
    }));
}
