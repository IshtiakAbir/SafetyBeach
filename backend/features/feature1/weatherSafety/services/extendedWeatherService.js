const BEACHES = {
    "Cox's Bazar": { lat: 21.4272, lon: 92.0058 },
    "Kuakata": { lat: 21.8167, lon: 90.1167 },
    "Saint Martin": { lat: 20.6274, lon: 92.3220 }
};

const CURRENT_FIELDS = [
    'temperature_2m',
    'relative_humidity_2m',
    'apparent_temperature',
    'is_day',
    'precipitation',
    'rain',
    'weather_code',
    'cloud_cover',
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m'
];

const HOURLY_FIELDS = [
    'temperature_2m',
    'apparent_temperature',
    'precipitation_probability',
    'precipitation',
    'weather_code',
    'visibility',
    'uv_index',
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m'
];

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
        source: 'Open-Meteo Weather API',
        message: 'Weather forecast unavailable.'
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
                    `Weather API HTTP ${response.status}`
                );

                error.retryable =
                    response.status >= 500;

                throw error;
            }

            return await response.json();

        } catch (error) {
            if (attempt === 1 ||
                error.retryable === false) {
                throw error;
            }

            await new Promise(resolve =>
                setTimeout(resolve, 1000)
            );
        }
    }
}

async function loadWeather(location) {
    const beach = BEACHES[location];

    const params = new URLSearchParams({
        latitude: String(beach.lat),
        longitude: String(beach.lon),
        current: CURRENT_FIELDS.join(','),
        hourly: HOURLY_FIELDS.join(','),
        forecast_days: '2',
        timezone: 'GMT',
        wind_speed_unit: 'kmh',
        temperature_unit: 'celsius',
        precipitation_unit: 'mm'
    });

    try {
        const raw = await fetchWithRetry(
            `https://api.open-meteo.com/v1/forecast?${params}`
        );

        const current = raw.current;
        const hourly = raw.hourly;
        const now = Date.now();

        const modelTime = parseTime(current?.time);

        if (
            !Number.isFinite(modelTime) ||
            Math.abs(now - modelTime) > MAX_AGE
        ) {
            throw new Error('Invalid forecast timestamp');
        }

        if (
            raw.current_units?.wind_speed_10m !== 'km/h' ||
            raw.current_units?.precipitation !== 'mm' ||
            raw.current_units?.temperature_2m !== '\u00b0C'
        ) {
            throw new Error('Unexpected weather units');
        }

        const forecast = [];

        for (
            let i = 0;
            i < (hourly?.time?.length || 0);
            i++
        ) {
            const time = parseTime(hourly.time[i]);

            if (
                !Number.isFinite(time) ||
                time < now ||
                time >= now + 24 * 60 * 60 * 1000
            ) continue;

            forecast.push({
                time: new Date(time).toISOString(),
                temperature: number(hourly.temperature_2m?.[i]),
                feelsLike: number(hourly.apparent_temperature?.[i]),
                rainProbability: number(hourly.precipitation_probability?.[i]),
                precipitation: number(hourly.precipitation?.[i]),
                weatherCode: number(hourly.weather_code?.[i]),
                visibility: number(hourly.visibility?.[i]),
                uvIndex: number(hourly.uv_index?.[i]),
                windSpeed: number(hourly.wind_speed_10m?.[i]),
                windDirection: number(hourly.wind_direction_10m?.[i]),
                windGust: number(hourly.wind_gusts_10m?.[i])
            });
        }

        const nearestIndex = hourly?.time?.findIndex(
            time => parseTime(time) ===
                Math.floor(modelTime / 3600000) * 3600000
        ) ?? -1;

        const result = {
            available: true,
            location,
            source: 'Open-Meteo Weather API',
            dataType: 'MODEL_FORECAST',
            modelTime: new Date(modelTime).toISOString(),
            fetchedAt: new Date(now).toISOString(),
            units: {
                temperature: 'Celsius',
                windSpeed: 'km/h',
                precipitation: 'mm',
                visibility: 'm'
            },
            current: {
                temperature: number(current.temperature_2m),
                humidity: number(current.relative_humidity_2m),
                feelsLike: number(current.apparent_temperature),
                isDay: number(current.is_day),
                precipitation: number(current.precipitation),
                rain: number(current.rain),
                weatherCode: number(current.weather_code),
                cloudCover: number(current.cloud_cover),
                windSpeed: number(current.wind_speed_10m),
                windDirection: number(current.wind_direction_10m),
                windGust: number(current.wind_gusts_10m),
                visibility: number(hourly?.visibility?.[nearestIndex]),
                uvIndex: number(hourly?.uv_index?.[nearestIndex])
            },
            forecast
        };

        cache.set(location, result);
        return result;

    } catch (error) {
        console.warn(
            `[WeatherSafety] ${location}: ${error.message}`
        );

        const previous = cache.get(location);

        if (
            previous &&
            Math.abs(Date.now() -
                Date.parse(previous.modelTime)) <= MAX_AGE
        ) {
            return {
                ...previous,
                cached: true
            };
        }

        return unavailable(location);
    }
}

export async function getExtendedWeather(location) {
    if (!Object.hasOwn(BEACHES, location)) {
        return unavailable(location);
    }

    const previous = cache.get(location);

    if (
        previous &&
        Date.now() - Date.parse(previous.fetchedAt) < CACHE_TTL &&
        Math.abs(Date.now() -
            Date.parse(previous.modelTime)) <= MAX_AGE
    ) {
        return {
            ...previous,
            cached: true
        };
    }

    if (pending.has(location)) {
        return pending.get(location);
    }

    const request = loadWeather(location);

    pending.set(location, request);

    try {
        return await request;
    } finally {
        pending.delete(location);
    }
}