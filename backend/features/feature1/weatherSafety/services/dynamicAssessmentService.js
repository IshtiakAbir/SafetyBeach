import { validateForecast } from './dataValidationService.js';
import { matchWarnings } from './warningMatchingService.js';

export function assessBeach(
    beachData,
    warningData,
    now = Date.now()
) {
    const location = beachData.location;

    const weather = validateForecast(
        'weather', beachData.weather, location, now
    );

    const marine = validateForecast(
        'marine', beachData.marine, location, now
    );

    const warnings = matchWarnings(
        location, warningData, now
    );

    const reasons = [];

    const relevantWarnings = [
        ...warnings.matchedWarnings,
        ...warnings.regionalWarnings
    ];

    const severeWarning = relevantWarnings.some(
        warning =>
            ['Severe', 'Extreme'].includes(warning.severity)
    );

    const weatherTrusted =
        weather.sourceValid &&
        weather.fresh &&
        weather.unitsValid;

    const current = weather.current;

    const thunderstorm =
        weatherTrusted &&
        [95, 96, 99].includes(current.weatherCode);

    const rainfall =
        weatherTrusted &&
        Number.isFinite(current.precipitation) &&
        current.precipitation > 0;

    let weatherStatus = 'INSUFFICIENT_DATA';

    if (severeWarning || thunderstorm) {
        weatherStatus = 'HIGH_RISK';

        if (severeWarning) {
            reasons.push(
                'Relevant severe or extreme BMD bulletin found.'
            );
        }

        if (thunderstorm) {
            reasons.push(
                'Thunderstorm indicated by the weather forecast.'
            );
        }

    } else if (
        relevantWarnings.length > 0 ||
        rainfall
    ) {
        weatherStatus = 'CAUTION';

        if (rainfall) {
            reasons.push('Precipitation detected.');
        }

        if (relevantWarnings.length > 0) {
            reasons.push(
                'Relevant official weather advisory found.'
            );
        }

    } else if (weather.essentialAvailable) {
        weatherStatus = 'NO_WEATHER_HAZARD_DETECTED';

        reasons.push(
            'No thunderstorm, precipitation or matched bulletin detected by the implemented checks.'
        );
    }

    if (!weather.essentialAvailable) {
        reasons.push(
            'Essential current weather data is incomplete or unavailable.'
        );
    }

    if (!marine.essentialAvailable) {
        reasons.push(
            'Essential marine forecast data is incomplete or unavailable.'
        );
    }

    if (warnings.feedStatus !== 'FEED_RETRIEVED') {
        reasons.push(
            'Official warning feed could not be fully retrieved.'
        );
    }

    if (warnings.unresolvedWarnings.length > 0) {
        reasons.push(
            'Some official bulletins have unconfirmed geographic relevance.'
        );
    }

    const activities = [
        'Beach Visit',
        'Swimming',
        'Surfing'
    ].map(activity => {
        let status = weatherStatus;
        let message = '';

        if (weatherStatus === 'HIGH_RISK') {
            status = 'AVOID';
            message =
                'Avoid the activity during the indicated hazard. Follow official instructions.';

        } else if (activity !== 'Beach Visit') {
            status = 'LOCAL_SAFETY_UNVERIFIED';

            message = marine.essentialAvailable
                ? 'Marine forecasts are available. Local water safety has not been verified.'
                : 'Marine forecast data and local water safety are not fully verified.';

        } else if (weatherStatus === 'CAUTION') {
            message =
                'Weather concerns detected. Review official advisories and local restrictions.';

        } else if (weatherStatus === 'INSUFFICIENT_DATA') {
            message =
                'A weather assessment cannot be completed.';

        } else {
            message =
                'No hazard detected by the implemented weather checks. This does not confirm beach safety.';
        }

        return { activity, status, message };
    });

    return {
        location,
        assessedAt: new Date(now).toISOString(),

        weatherStatus,
        reasons,

        dataQuality: {
            weather,
            marine
        },

        officialWarnings: warnings,

        localSafety: {
            verified: false,
            flagStatus: 'UNKNOWN',
            ripCurrentStatus: 'UNKNOWN'
        },

        activities,

        disclaimer:
            'Forecast-based information, not official safety clearance.'
    };
}