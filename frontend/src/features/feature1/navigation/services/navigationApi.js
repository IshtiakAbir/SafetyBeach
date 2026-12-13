import { api } from '../../../../services/api.js';

const BASE = '/feature1/navigation';

export const searchCatalogueLocations = async (query) => {
    const params = new URLSearchParams({
        q: query,
        limit: '20'
    });

    const response = await api.get(
        `${BASE}/locations?${params}`
    );

    return response.data || [];
};

export const searchExternalLocations = async (query) => {
    const params = new URLSearchParams({
        q: query
    });

    return api.get(`${BASE}/geocode?${params}`);
};

export const fetchDrivingRoute = async (origin, destination) => {
    const response = await api.post(`${BASE}/route`, {
        origin: {
            latitude: origin.latitude,
            longitude: origin.longitude
        },
        destination: {
            latitude: destination.latitude,
            longitude: destination.longitude
        }
    });

    return response.data;
};

export const fetchNearbyFacilities = async (
    latitude,
    longitude,
    radiusKm = 5
) => {
    const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        radiusKm: String(radiusKm)
    });

    const response = await api.get(
        `${BASE}/facilities?${params}`
    );

    return response.data || [];
};
