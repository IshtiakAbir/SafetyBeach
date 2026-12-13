import { api } from '../../../../services/api.js';

const BASE = '/feature1/surfing';

export async function fetchSurfingBeaches() {
    return api.get(`${BASE}/beaches`);
}

export async function fetchSurfingForecast(beachId) {
    if (!beachId) {
        throw new Error('Beach ID is required.');
    }

    return api.get(
        `${BASE}/forecast/${encodeURIComponent(beachId)}`
    );
}
