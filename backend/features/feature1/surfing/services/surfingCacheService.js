import mongoose from 'mongoose';
import SurfingForecastCache from '../models/SurfingForecastCache.js';

import {
    validateForecast
} from '../../weatherSafety/services/dataValidationService.js';

const MAX_AGE = 30 * 60 * 1000;
const RETENTION = 48 * 60 * 60 * 1000;

function getFilter(category, beach) {
    return {
        locationId: beach.id,
        latitude: beach.latitude,
        longitude: beach.longitude,
        category
    };
}

function isValid(category, beach, data) {
    if (!['weather', 'marine'].includes(category)) {
        return false;
    }

    if (
        !data ||
        data.available !== true ||
        data.location !== beach.name ||
        !Array.isArray(data.forecast)
    ) {
        return false;
    }

    const quality = validateForecast(
        category,
        data,
        beach.name
    );

    return quality.essentialAvailable &&
        quality.forecastHours > 0;
}

export async function saveSurfingForecast(
    category,
    beach,
    data
) {
    if (
        mongoose.connection.readyState !== 1 ||
        !isValid(category, beach, data)
    ) {
        return false;
    }

    try {
        const filter = getFilter(category, beach);
        const fetchedAt = new Date(data.fetchedAt);

        await SurfingForecastCache.updateOne(
            {
                ...filter,
                $or: [
                    { fetchedAt: { $lt: fetchedAt } },
                    { fetchedAt: { $exists: false } }
                ]
            },
            {
                $set: {
                    source: data.source,
                    modelTime: new Date(data.modelTime),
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
        if (error.code === 11000) {
            return false;
        }

        console.warn(
            '[SurfingCache] Save failed:',
            error.message
        );

        return false;
    }
}

export async function readSurfingForecast(
    category,
    beach
) {
    if (mongoose.connection.readyState !== 1) {
        return null;
    }

    try {
        const now = Date.now();

        const record = await SurfingForecastCache.findOne({
            ...getFilter(category, beach),

            fetchedAt: {
                $gte: new Date(now - MAX_AGE),
                $lte: new Date(now)
            },

            expiresAt: {
                $gt: new Date(now)
            }

        }).lean();

        if (
            !record ||
            !isValid(category, beach, record.payload)
        ) {
            return null;
        }

        return {
            ...record.payload,

            cached: true,
            cacheSource: 'MongoDB',

            forecast: record.payload.forecast.filter(item => {
                const time = Date.parse(item.time);

                return Number.isFinite(time) &&
                    time >= Math.floor(now / 3600000) * 3600000 &&
                    time < Math.floor(now / 3600000) * 3600000 + RETENTION;
            })
        };

    } catch (error) {
        console.warn(
            '[SurfingCache] Read failed:',
            error.message
        );

        return null;
    }
}
