import axios from 'axios';

const BASE_URL = (
    process.env.GEOCODING_BASE_URL ||
    'https://nominatim.openstreetmap.org'
).replace(/\/+$/, '');

const CACHE_TTL = 24 * 60 * 60 * 1000;
const MAX_CACHE_SIZE = 500;
const REQUEST_INTERVAL = 1100;

const cache = new Map();

let lastRequestTime = 0;
let requestQueue = Promise.resolve();
let pendingRequests = 0;

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

const getCached = key => {
    const entry = cache.get(key);

    if (!entry) return null;

    if (Date.now() - entry.createdAt >= CACHE_TTL) {
        cache.delete(key);
        return null;
    }

    return entry.data;
};

const saveCache = (key, data) => {

    if (cache.size >= MAX_CACHE_SIZE) {
        cache.delete(cache.keys().next().value);
    }

    cache.set(key, {
        createdAt: Date.now(),
        data
    });
};

export const searchExternalLocations = async (query) => {

    if (typeof query !== 'string') {
        throw new Error('Invalid search query');
    }

    const search = query.trim().replace(/\s+/g, ' ');

    if (search.length < 3 || search.length > 120) {
        throw new Error('Search must contain 3 to 120 characters');
    }

    const key = search.toLowerCase();

    const cached = getCached(key);

    if (cached !== null) {
        return {
            cached: true,
            data: cached
        };
    }

    if (pendingRequests >= 5) {
        throw new Error('Search service is busy');
    }

    pendingRequests++;

    const task = requestQueue.then(async () => {

        const existing = getCached(key);

        if (existing !== null) {
            return {
                cached: true,
                data: existing
            };
        }

        const wait = Math.max(
            0,
            REQUEST_INTERVAL -
            (Date.now() - lastRequestTime)
        );

        if (wait > 0) {
            await sleep(wait);
        }

        lastRequestTime = Date.now();

        const response = await axios.get(
            `${BASE_URL}/search`,
            {
                params: {
                    q: search,
                    format: 'jsonv2',
                    countrycodes: 'bd',
                    addressdetails: 1,
                    limit: 5
                },
                timeout: 10000,
                headers: {
                    'User-Agent': 'SafetyBeach-CSE471/1.0 (https://safetybeach.onrender.com)',
                    'Accept-Language': 'en'
                }
            }
        );

        if (!Array.isArray(response.data)) {
            throw new Error('Invalid geocoding response');
        }

        const locations = response.data
            .map(place => ({
                id: `osm-${place.osm_type}-${place.osm_id}`,
                name: place.name ||
                    place.display_name?.split(',')[0] ||
                    'Unnamed location',
                address: place.display_name || '',
                latitude: Number(place.lat),
                longitude: Number(place.lon),
                category: place.type || 'Place',
                source: 'OpenStreetMap / Nominatim',
                attribution: 'OpenStreetMap contributors'
            }))
            .filter(place =>
                Number.isFinite(place.latitude) &&
                Number.isFinite(place.longitude) &&
                place.latitude >= -90 &&
                place.latitude <= 90 &&
                place.longitude >= -180 &&
                place.longitude <= 180
            );

        saveCache(key, locations);

        return {
            cached: false,
            data: locations
        };
    });

    requestQueue = task.catch(() => {});

    try {
        return await task;
    } finally {
        pendingRequests--;
    }
};
