import mongoose from 'mongoose';
import ForecastCache from '../models/ForecastCache.js';

const MAX_AGE = 30 * 60 * 1000;
const RETENTION = 24 * 60 * 60 * 1000;

const SOURCES = {
    weather: 'Open-Meteo Weather API',
    marine: 'Open-Meteo Marine API'
};

function isValid(category, location, data) {
    if (!Object.hasOwn(SOURCES, category)) return false;

    if (
        data?.available !== true ||
        data.location !== location ||
        data.source !== SOURCES[category] ||
        !data.current ||
        !Array.isArray(data.forecast)
    ) return false;

    const modelTime = Date.parse(data.modelTime);
    const fetchedAt = Date.parse(data.fetchedAt);
    const now = Date.now();

    return Number.isFinite(modelTime) &&
        Number.isFinite(fetchedAt) &&
        Math.abs(now - modelTime) <= MAX_AGE &&
        fetchedAt <= now &&
        now - fetchedAt <= MAX_AGE;
}

export async function saveForecast(category, location, data) {
    if (
        mongoose.connection.readyState !== 1 ||
        !isValid(category, location, data)
    ) return false;

    try {
        const modelTime = new Date(data.modelTime);
        const fetchedAt = new Date(data.fetchedAt);

        const existing = await ForecastCache.findOne({
            location,
            category
        }).lean();

        if (
            existing &&
            new Date(existing.fetchedAt) >= fetchedAt
        ) return true;

        await ForecastCache.updateOne(
            { location, category },
            {
                $set: {
                    source: data.source,
                    modelTime,
                    fetchedAt,
                    payload: data,
                    expiresAt: new Date(
                        fetchedAt.getTime() + RETENTION
                    )
                }
            },
            {
                upsert: true,
                runValidators: true
            }
        );

        return true;

    } catch (error) {
        console.warn('[ForecastCache] Save failed:', error.message);
        return false;
    }
}

export async function readForecast(category, location) {
    if (mongoose.connection.readyState !== 1) {
        return null;
    }

    try {
        const record = await ForecastCache.findOne({
            location,
            category,
            expiresAt: { $gt: new Date() }
        }).lean();

        if (
            !record ||
            !isValid(category, location, record.payload)
        ) return null;

        const now = Date.now();

        return {
            ...record.payload,
            cached: true,
            cacheSource: 'MongoDB',
            forecast: record.payload.forecast.filter(item => {
                const time = Date.parse(item.time);

                return Number.isFinite(time) &&
                    time >= now &&
                    time < now + RETENTION;
            })
        };

    } catch (error) {
        console.warn('[ForecastCache] Read failed:', error.message);
        return null;
    }
}