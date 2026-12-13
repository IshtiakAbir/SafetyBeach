import Location from '../../../../models/Location.js';

const CATEGORIES = [
    'Beach',
    'Hotel',
    'Restaurant',
    'Tourist Attraction'
];

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const searchLocations = async ({
    query = '',
    category = '',
    limit = 30
} = {}) => {

    const search = String(query).trim().slice(0, 120);

    const safeLimit = Math.min(
        100,
        Math.max(1, Number.parseInt(limit, 10) || 30)
    );

    const filter = {
        isActive: true,
        latitude: {
            $type: 'number',
            $gte: -90,
            $lte: 90
        },
        longitude: {
            $type: 'number',
            $gte: -180,
            $lte: 180
        }
    };

    if (category) {
        if (!CATEGORIES.includes(category)) {
            throw new Error('Invalid location category');
        }

        filter.category = category;
    }

    if (search) {
        const pattern = new RegExp(
            escapeRegex(search),
            'i'
        );

        filter.$or = [
            { name: pattern },
            { address: pattern },
            { district: pattern },
            { tags: pattern }
        ];
    }

    const locations = await Location.find(filter)
        .select(
            'name slug category address district latitude longitude coverImage'
        )
        .sort({ name: 1 })
        .limit(safeLimit)
        .lean();

    return locations.map((location) => ({
        id: String(location._id),
        name: location.name,
        slug: location.slug,
        category: location.category,
        address: location.address,
        district: location.district,
        latitude: location.latitude,
        longitude: location.longitude,
        coverImage: location.coverImage,
        source: 'SafetyBeach location catalogue'
    }));
};
