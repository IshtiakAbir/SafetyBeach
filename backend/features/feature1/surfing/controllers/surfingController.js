import { assessConditions } from '../services/parameterAssessmentService.js';
import { buildHourlyAdvisories } from '../services/hourlyAdvisoryService.js';
import {
    getBeachLocations
} from '../services/beachLocationService.js';

import {
    getSurfingForecast
} from '../services/surfingForecastService.js';

import {
    getSurfingWarnings
} from '../services/surfingWarningService.js';

export async function getBeaches(req, res, next) {
    try {
        const beaches = await getBeachLocations();

        return res.json({
            success: true,
            total: beaches.length,
            data: beaches
        });

    } catch (error) {
        next(error);
    }
}

export async function getForecast(req, res, next) {
    try {
        const { beachId } = req.params;

        if (!/^[a-f0-9]{24}$/i.test(beachId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid beach ID.'
            });
        }

        const beaches = await getBeachLocations();

        const beach = beaches.find(
            item => item.id === beachId.toLowerCase()
        );

        if (!beach) {
            return res.status(404).json({
                success: false,
                message: 'Beach not found.'
            });
        }

        const [forecast, warnings] = await Promise.all([
            getSurfingForecast(beach),
            getSurfingWarnings(beach)
        ]);

        const relevantWarnings = [
            ...warnings.matchedWarnings,
            ...warnings.regionalWarnings
        ].filter(item => Date.parse(item.effective) <= Date.now() && Date.parse(item.expires) > Date.now());

        const severeWarning = relevantWarnings.some(
            item => ['Severe', 'Extreme'].includes(
                item.severity
            )
        );

        const thunderstorm =
            forecast.dataAvailability.weather &&
            [95, 96, 99].includes(
                forecast.weather.current?.weatherCode
            );

        let status = 'LOCAL_SAFETY_UNVERIFIED';

        if (severeWarning || thunderstorm) {
            status = 'AVOID_WATER_ACTIVITY';

        } else if (relevantWarnings.length > 0) {
            status = 'OFFICIAL_WEATHER_ADVISORY';

        } else if (
            !forecast.dataAvailability.weather ||
            !forecast.dataAvailability.marine ||
            warnings.feedStatus !== 'FEED_RETRIEVED' ||
            warnings.unresolvedWarnings.length > 0
        ) {
            status = 'INSUFFICIENT_DATA';
        }

        res.set('Cache-Control', 'no-store');

        return res.json({
            success: true,
            data: {
                ...forecast,
                officialWarnings: warnings,

                parameterAssessments: assessConditions(
                    forecast.weather?.current,
                    forecast.marine?.current,
                    forecast.dataQuality
                ),
                hourlyAdvisories: buildHourlyAdvisories(
                    forecast,
                    warnings,
                    Date.now(),
                    { hours: 48, calendarDays: 2 }
                ),
                advisory: {
                    status,
                    severeWarning,
                    thunderstorm,
                    localSafetyVerified: false,
                    message: 'Follow official warnings, beach restrictions and lifeguard instructions.'
                }
            }
        });

    } catch (error) {
        next(error);
    }
}
