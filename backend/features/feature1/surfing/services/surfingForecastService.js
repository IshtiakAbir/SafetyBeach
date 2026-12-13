import {
    getExtendedWeather
} from '../../weatherSafety/services/extendedWeatherService.js';

import {
    getExtendedMarine
} from '../../weatherSafety/services/extendedMarineService.js';

import {
    validateForecast
} from '../../weatherSafety/services/dataValidationService.js';

import {
    saveSurfingForecast,
    readSurfingForecast
} from './surfingCacheService.js';

const REFRESH_INTERVAL = 5 * 60 * 1000;
const FORECAST_HOURS = 48;
const FORECAST_DURATION = FORECAST_HOURS * 60 * 60 * 1000;

const finite = value => Number.isFinite(value);

const nonNegative = value =>
    finite(value) && value >= 0;

const direction = value =>
    finite(value) && value >= 0 && value <= 360;

const percentage = value =>
    finite(value) && value >= 0 && value <= 100;

const RULES = {
    weather: {
        temperature: finite,
        feelsLike: finite,
        windSpeed: nonNegative,
        windDirection: direction,
        windGust: nonNegative,
        precipitation: nonNegative,
        rainProbability: percentage,
        visibility: nonNegative,
        uvIndex: nonNegative,
        weatherCode: value =>
            [0,1,2,3,45,48,51,53,55,56,57,
             61,63,65,66,67,71,73,75,77,
             80,81,82,85,86,95,96,99].includes(value)
    },

    marine: {
        waveHeight: nonNegative,
        waveDirection: direction,
        wavePeriod: nonNegative,
        windWaveHeight: nonNegative,
        swellWaveHeight: nonNegative,
        swellDirection: direction,
        swellPeriod: nonNegative,
        currentVelocity: nonNegative,
        currentDirection: direction,
        seaLevel: finite,
        seaTemperature: finite
    }
};

function normalizeHourly(category, forecast) {
    const now = Date.now();
    const records = new Map();

    for (const item of forecast || []) {
        const time = Date.parse(item?.time);

        if (
            !Number.isFinite(time) ||
            time < Math.floor(now / 3600000) * 3600000 ||
            time >= Math.floor(now / 3600000) * 3600000 + FORECAST_DURATION
        ) {
            continue;
        }

        const normalized = {
            time: new Date(time).toISOString()
        };

        for (const [field, validate] of
            Object.entries(RULES[category])) {

            normalized[field] = validate(item[field])
                ? item[field]
                : null;
        }

        records.set(time, normalized);
    }

    return [...records.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(entry => entry[1]);
}

function unavailable(category, beach) {
    return {
        available: false,
        category,
        location: beach.name,
        forecast: [],
        message: 'Recent forecast data unavailable.'
    };
}

async function collect(category, beach, loader) {
    const cached = await readSurfingForecast(
        category,
        beach
    );

    if (
        cached &&
        Date.now() - Date.parse(cached.fetchedAt)
            < REFRESH_INTERVAL
    ) {
        return cached;
    }

    try {
        const data = await loader(beach.name, {
            lat: beach.latitude,
            lon: beach.longitude
        }, { forecastHours: FORECAST_HOURS });

        const quality = validateForecast(
            category,
            data,
            beach.name
        );

        if (
            quality.essentialAvailable &&
            quality.forecastHours > 0
        ) {
            await saveSurfingForecast(
                category,
                beach,
                data
            );

            return {
                ...data,
                cacheSource: data.cached
                    ? 'Memory'
                    : 'API'
            };
        }

    } catch (error) {
        console.warn(
            '[SurfingForecast]',
            category,
            error.message
        );
    }

    return await readSurfingForecast(
        category,
        beach
    ) || unavailable(category, beach);
}

export async function getSurfingForecast(beach) {
    const [weather, marine] = await Promise.all([
        collect('weather', beach, getExtendedWeather),
        collect('marine', beach, getExtendedMarine)
    ]);

    const weatherQuality = validateForecast(
        'weather',
        weather,
        beach.name
    );

    const marineQuality = validateForecast(
        'marine',
        marine,
        beach.name
    );

    const weatherAvailable =
        weatherQuality.essentialAvailable;

    const marineAvailable =
        marineQuality.essentialAvailable;

    return {
        beach,
        generatedAt: new Date().toISOString(),

        dataAvailability: {
            weather: weatherAvailable,
            marine: marineAvailable
        },

        weather: weatherAvailable ? {
            ...weather,
            current: {
                ...weatherQuality.current,
                rainProbability: normalizeHourly(
                    'weather',
                    weather.forecast
                ).find(item => Number.isFinite(item.rainProbability))
                    ?.rainProbability ?? null
            },
            forecast: normalizeHourly(
                'weather',
                weather.forecast
            )
        } : unavailable('weather', beach),

        marine: marineAvailable ? {
            ...marine,
            current: marineQuality.current,
            forecast: normalizeHourly(
                'marine',
                marine.forecast
            )
        } : unavailable('marine', beach),

        dataQuality: {
            weather: weatherQuality,
            marine: marineQuality
        },

        tidePrediction: {
            available: false,
            message: 'Verified tide prediction unavailable.'
        },

        localSafetyVerified: false,

        notice: 'Model forecasts do not establish local water safety. Follow official warnings and lifeguard instructions.'
    };
}
