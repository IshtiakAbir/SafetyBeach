import axios from 'axios';

const OSRM_BASE_URL = (
    process.env.OSRM_BASE_URL ||
    'https://router.project-osrm.org'
).replace(/\/+$/, '');

const isValidPoint = (point) => {
    return point &&
        Number.isFinite(point.latitude) &&
        Number.isFinite(point.longitude) &&
        point.latitude >= -90 &&
        point.latitude <= 90 &&
        point.longitude >= -180 &&
        point.longitude <= 180;
};

export const calculateRoute = async (origin, destination) => {

    if (!isValidPoint(origin) || !isValidPoint(destination)) {
        throw new Error('Invalid coordinates');
    }

    const coordinates =
        `${origin.longitude},${origin.latitude};` +
        `${destination.longitude},${destination.latitude}`;

    const response = await axios.get(
        `${OSRM_BASE_URL}/route/v1/driving/${coordinates}`,
        {
            params: {
                overview: 'full',
                geometries: 'geojson',
                steps: true,
                alternatives: false
            },
            timeout: 10000,
            headers: {
                'User-Agent': 'SafetyBeach-CSE471/1.0'
            }
        }
    );

    const route = response.data?.routes?.[0];

    if (
        response.data?.code !== 'Ok' ||
        !route ||
        !Number.isFinite(route.distance) ||
        !Number.isFinite(route.duration) ||
        route.geometry?.type !== 'LineString' ||
        !Array.isArray(route.geometry.coordinates) ||
        route.geometry.coordinates.length < 2
    ) {
        throw new Error('No valid driving route found');
    }

    const steps = (route.legs || []).flatMap(
        leg => (leg.steps || []).map(step => ({
            road: step.name || '',
            distanceMeters: step.distance,
            durationSeconds: step.duration,
            maneuver: step.maneuver?.type,
            modifier: step.maneuver?.modifier || ''
        }))
    );

    return {
        provider: 'OSRM',
        mode: 'driving',
        distanceKm: Number((route.distance / 1000).toFixed(2)),
        durationMinutes: Math.round(route.duration / 60),
        geometry: route.geometry,
        steps,
        estimated: true
    };
};
