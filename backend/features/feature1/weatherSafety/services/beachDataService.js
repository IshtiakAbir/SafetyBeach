import { getExtendedWeather } from './extendedWeatherService.js';
import { getExtendedMarine } from './extendedMarineService.js';

import {
    saveForecast,
    readForecast
} from './forecastCacheService.js';

async function collect(category, location, loader) {
    let result;

    try {
        result = await loader(location);

        if (result?.available === true) {
            await saveForecast(category, location, result);

            return {
                ...result,
                cacheSource: result.cached ? 'Memory' : 'API'
            };
        }

    } catch (error) {
        console.warn(
            `[BeachData] ${category}: ${error.message}`
        );
    }

    const cached = await readForecast(category, location);

    if (cached) return cached;

    return {
        available: false,
        location,
        category,
        message: 'Recent forecast data unavailable.'
    };
}

export async function getBeachData(location) {
    const [weather, marine] = await Promise.all([
        collect('weather', location, getExtendedWeather),
        collect('marine', location, getExtendedMarine)
    ]);

    return {
        location,
        weather,
        marine,
        collectedAt: new Date().toISOString(),
        dataAvailability: {
            weather: weather.available === true,
            marine: marine.available === true
        }
    };
}