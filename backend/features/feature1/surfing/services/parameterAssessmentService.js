const result = (status, label, reason) => ({
    status,
    label,
    reason
});

const THUNDERSTORM = [95, 96, 99];

const ADVERSE_WEATHER = [
    45, 48, 51, 53, 55, 56, 57,
    61, 63, 65, 66, 67,
    71, 73, 75, 77,
    80, 81, 82, 85, 86
];

const WEATHER_CODES = [
    0, 1, 2, 3,
    ...THUNDERSTORM,
    ...ADVERSE_WEATHER
];

export function assessParameter(key, value, quality) {

    if (
        quality?.fresh !== true ||
        quality?.sourceValid !== true ||
        quality?.unitsValid !== true
    ) {
        return result(
            'neutral',
            'Unverified data',
            'Forecast freshness, source or units are unverified.'
        );
    }

    if (!Number.isFinite(value)) {
        return result(
            'neutral',
            'Unavailable',
            'Valid API measurement unavailable.'
        );
    }

    const signed = [
        'temperature',
        'feelsLike',
        'seaTemperature'
    ];

    if (!signed.includes(key) && key !== 'seaLevel' && value < 0) {
        return result(
            'neutral',
            'Invalid reading',
            'Measurement is outside its valid range.'
        );
    }

    if (
        (key.endsWith('Direction') && value > 360) ||
        (['humidity', 'cloudCover', 'rainProbability'].includes(key)
            && value > 100)
    ) {
        return result(
            'neutral',
            'Invalid reading',
            'Measurement is outside its valid range.'
        );
    }

    switch (key) {

        case 'weatherCode':

            if (!WEATHER_CODES.includes(value))
                return result(
                    'neutral',
                    'Unknown weather code',
                    'Weather classification unavailable.'
                );

            if (THUNDERSTORM.includes(value))
                return result(
                    'danger',
                    'Lightning hazard',
                    'Thunderstorm forecast. Avoid water activities.'
                );

            if (ADVERSE_WEATHER.includes(value))
                return result(
                    'caution',
                    'Adverse weather',
                    'Precipitation or fog forecast.'
                );

            return result(
                value <= 1 ? 'positive' : 'neutral',
                ['Clear sky', 'Mainly clear', 'Partly cloudy', 'Overcast'][value],
                'No thunderstorm or precipitation indicated by this code.'
            );

        case 'uvIndex':

            if (value >= 11)
                return result('danger', 'Extreme UV',
                    'Extreme UV exposure category.');

            if (value >= 8)
                return result('danger', 'Very high UV',
                    'Very high UV exposure category.');

            if (value >= 6)
                return result('caution', 'High UV',
                    'High UV exposure category.');

            if (value >= 3)
                return result('caution', 'Moderate UV',
                    'Sun protection recommended.');

            return result('positive', 'Low UV',
                'Low UV exposure category only.');

        case 'precipitation':

            return value > 0
                ? result('caution', 'Precipitation detected',
                    'Rain or other precipitation reported.')
                : result('positive', 'No precipitation',
                    'No precipitation reported for this interval.');

        case 'windSpeed':
        case 'windGust': {
            const limits = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
            const names = ['Calm','Light air','Light breeze','Gentle breeze','Moderate breeze','Fresh breeze','Strong breeze','Near gale','Gale','Strong gale','Storm','Violent storm','Hurricane force'];
            const index = limits.findIndex(limit => value < limit);
            const force = index < 0 ? 12 : index;
            return result(force >= 8 ? 'danger' : force >= 6 ? 'caution' : force <= 2 ? 'positive' : 'neutral',
                key === 'windGust' ? 'Gust: ' + names[force] : names[force],
                'Wind intensity reference (Beaufort speed bands); not a local water safety rating.');
        }
        case 'waveHeight': {
            const limits = [0, 0.1, 0.5, 1.25, 2.5, 4, 6, 9, 14];
            const names = ['Glassy','Rippled','Smooth','Slight','Moderate','Rough','Very rough','High','Very high','Phenomenal'];
            const index = limits.findIndex(limit => value <= limit);
            const state = index < 0 ? 9 : index;
            return result(state >= 6 ? 'danger' : state >= 5 ? 'caution' : 'neutral', names[state] + ' sea', 'Modelled sea state; breaking waves and rip currents may differ.');
        }

        case 'wavePeriod':
        case 'swellPeriod':
            return result('neutral', 'Wave interval',
                'Time between successive waves.');

        case 'swellWaveHeight':
            return result('neutral', 'Modelled swell',
                'Local breaking waves require additional information.');

        case 'currentVelocity':
            return result('neutral', 'Modelled current',
                'Local rip-current risk is unverified.');

        case 'seaTemperature':
            return result('neutral', 'Sea temperature',
                'Modelled sea surface temperature.');

        case 'visibility':
            return result(value < 1000 ? 'caution' : value >= 10000 ? 'positive' : 'neutral', value < 1000 ? 'Poor visibility' : value >= 10000 ? 'Good visibility' : 'Reduced visibility', 'Atmospheric visibility only.');

        case 'temperature':
        case 'feelsLike':
            return result('neutral', 'Temperature measurement',
                'Current atmospheric temperature information.');

        case 'humidity':
            return result('neutral', 'Relative humidity',
                'Atmospheric moisture measurement.');

        case 'cloudCover':
            return result('neutral', 'Cloud coverage',
                'Estimated sky coverage.');

        case 'windDirection':
        case 'waveDirection':
        case 'swellDirection':
        case 'currentDirection': {

            const directions = [
                'North', 'North-East',
                'East', 'South-East',
                'South', 'South-West',
                'West', 'North-West'
            ];

            return result(
                'neutral',
                directions[Math.round(value / 45) % 8],
                'Direction reported by the forecast model.'
            );
        }

        default:
            return result('neutral', 'Informational',
                'API measurement.');
    }
}

export function assessConditions(weather, marine, quality) {

    const assessments = {};

    for (const [key, value] of Object.entries(weather || {})) {
        if (key !== 'time') {
            assessments[key] = assessParameter(
                key, value, quality?.weather
            );
        }
    }

    for (const [key, value] of Object.entries(marine || {})) {
        if (key !== 'time') {
            assessments[key] = assessParameter(
                key, value, quality?.marine
            );
        }
    }

    return assessments;
}
