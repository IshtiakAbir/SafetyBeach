const BEACHES = {
    "Cox's Bazar": { lat: 21.4272, lon: 92.0058 },
    "Kuakata": { lat: 21.8167, lon: 90.1167 },
    "Saint Martin": { lat: 20.6274, lon: 92.3220 }
};

const FIELDS = {
    waveHeight: 'wave_height',
    waveDirection: 'wave_direction',
    wavePeriod: 'wave_period',
    windWaveHeight: 'wind_wave_height',
    swellWaveHeight: 'swell_wave_height',
    swellDirection: 'swell_wave_direction',
    swellPeriod: 'swell_wave_period',
    currentVelocity: 'ocean_current_velocity',
    currentDirection: 'ocean_current_direction',
    seaLevel: 'sea_level_height_msl',
    seaTemperature: 'sea_surface_temperature'
};

const cache = new Map();
const pending = new Map();

const CACHE_TTL = 5 * 60 * 1000;
const MAX_AGE = 30 * 60 * 1000;

const number = value =>
    Number.isFinite(value) ? value : null;

const parseTime = value =>
    typeof value === 'string'
        ? Date.parse(value + 'Z')
        : NaN;

function unavailable(location) {
    return {
        available: false,
        location,
        source: 'Open-Meteo Marine API',
        message: 'Marine forecast unavailable.'
    };
}

function normalize(data, index = null) {
    return Object.fromEntries(
        Object.entries(FIELDS).map(([key, field]) => [
            key,
            number(
                index === null
                    ? data?.[field]
                    : data?.[field]?.[index]
            )
        ])
    );
}

function isFresh(data) {
    return data &&
        Math.abs(
            Date.now() - Date.parse(data.modelTime)
        ) <= MAX_AGE;
}

function cachedResult(data) {
    const now = Date.now();

    return {
        ...data,
        cached: true,
        forecast: data.forecast.filter(item =>
            Date.parse(item.time) >= now
        )
    };
}

async function fetchWithRetry(url) {
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const response = await fetch(url, {
                signal: AbortSignal.timeout(12000)
            });

            if (!response.ok) {
                const error = new Error(
                    `Marine API HTTP ${response.status}`
                );

                error.retryable = response.status >= 500;
                throw error;
            }

            return await response.json();

        } catch (error) {
            if (
                attempt === 1 ||
                error.retryable === false
            ) {
                throw error;
            }

            await new Promise(resolve =>
                setTimeout(resolve, 1000)
            );
        }
    }
}

async function loadMarine(location, coordinates, cacheKey, forecastHours) {
    const beach = coordinates;
    const fields = Object.values(FIELDS).join(',');

    const params = new URLSearchParams({
        latitude: String(beach.lat),
        longitude: String(beach.lon),
        current: fields,
        hourly: fields,
        forecast_days: '2',
        timezone: 'GMT'
    });

    try {
        const raw = await fetchWithRetry(
            `https://marine-api.open-meteo.com/v1/marine?${params}`
        );

        const now = Date.now();
        const modelTime = parseTime(raw.current?.time);

        if (
            !Number.isFinite(modelTime) ||
            Math.abs(now - modelTime) > MAX_AGE
        ) {
            throw new Error('Invalid marine timestamp');
        }

        const current = normalize(raw.current);

        const forecast = [];

        for (
            let i = 0;
            i < (raw.hourly?.time?.length || 0);
            i++
        ) {
            const time = parseTime(raw.hourly.time[i]);

            if (
                !Number.isFinite(time) ||
                time < now ||
                time >= now + forecastHours * 60 * 60 * 1000
            ) continue;

            forecast.push({
                time: new Date(time).toISOString(),
                ...normalize(raw.hourly, i)
            });
        }

        const result = {
            available: true,
            location,
            source: 'Open-Meteo Marine API',
            dataType: 'MODEL_FORECAST',
            modelTime: new Date(modelTime).toISOString(),
            fetchedAt: new Date(now).toISOString(),

            modelCoordinates: {
                latitude: raw.latitude,
                longitude: raw.longitude
            },

            units: Object.fromEntries(
                Object.entries(FIELDS).map(([key, field]) => [
                    key,
                    raw.current_units?.[field] ?? null
                ])
            ),

            current,
            forecast
        };

        if (cache.size >= 200) cache.delete(cache.keys().next().value); cache.set(cacheKey, result);

        return result;

    } catch (error) {
        console.warn(
            `[MarineSafety] ${location}: ${error.message}`
        );

        const previous = cache.get(cacheKey);

        if (isFresh(previous)) {
            return cachedResult(previous);
        }

        return unavailable(location);
    }
}

export async function getExtendedMarine(location, coordinates = null, options = {}) {
    const forecastHours = Number.isInteger(options.forecastHours) && options.forecastHours > 24 && options.forecastHours <= 48
        ? options.forecastHours
        : 24;
    const point = coordinates ??
        (Object.hasOwn(BEACHES, location)
            ? BEACHES[location]
            : null);

    if (
        !point ||
        !Number.isFinite(point.lat) ||
        !Number.isFinite(point.lon) ||
        Math.abs(point.lat) > 90 ||
        Math.abs(point.lon) > 180
    ) {
        return unavailable(location);
    }

    const cacheKey = coordinates
        ? JSON.stringify(forecastHours === 24
            ? [location, point.lat, point.lon]
            : [location, point.lat, point.lon, forecastHours])
        : (forecastHours === 24 ? location : JSON.stringify([location, forecastHours]));

    const previous = cache.get(cacheKey);

    if (
        isFresh(previous) &&
        Date.now() - Date.parse(previous.fetchedAt) < CACHE_TTL
    ) {
        return cachedResult(previous);
    }

    if (pending.has(cacheKey)) {
        return pending.get(cacheKey);
    }

    const request = loadMarine(location, point, cacheKey, forecastHours);

    pending.set(cacheKey, request);

    try {
        return await request;
    } finally {
        pending.delete(cacheKey);
    }
}
