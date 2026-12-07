const MAX_AGE = 30 * 60 * 1000;

const finite = value => Number.isFinite(value);

const nonNegative = value =>
    finite(value) && value >= 0;

const percentage = value =>
    finite(value) && value >= 0 && value <= 100;

const direction = value =>
    finite(value) && value >= 0 && value <= 360;

const weatherCode = value =>
    [0,1,2,3,45,48,51,53,55,56,57,61,63,65,
     66,67,71,73,75,77,80,81,82,85,86,95,96,99]
        .includes(value);

const RULES = {
    weather: {
        temperature: finite,
        humidity: percentage,
        feelsLike: finite,
        precipitation: nonNegative,
        weatherCode,
        windSpeed: nonNegative,
        windGust: nonNegative,
        windDirection: direction,
        visibility: nonNegative,
        uvIndex: nonNegative,
        cloudCover: percentage
    },

    marine: {
        waveHeight: nonNegative,
        wavePeriod: nonNegative,
        waveDirection: direction,
        windWaveHeight: nonNegative,
        swellWaveHeight: nonNegative,
        swellPeriod: nonNegative,
        swellDirection: direction,
        currentVelocity: nonNegative,
        currentDirection: direction,
        seaTemperature: finite,
        seaLevel: finite
    }
};

const ESSENTIAL = {
    weather: [
        'temperature',
        'precipitation',
        'weatherCode',
        'windSpeed',
        'windGust'
    ],

    marine: [
        'waveHeight',
        'wavePeriod',
        'swellWaveHeight',
        'currentVelocity'
    ]
};

const SOURCES = {
    weather: 'Open-Meteo Weather API',
    marine: 'Open-Meteo Marine API'
};

const UNITS = {
    weather: {
        temperature: 'Celsius',
        windSpeed: 'km/h',
        precipitation: 'mm',
        visibility: 'm'
    },

    marine: {
        waveHeight: 'm',
        wavePeriod: 's',
        swellWaveHeight: 'm',
        currentVelocity: 'km/h'
    }
};

export function validateForecast(
    category,
    data,
    location,
    now = Date.now()
) {
    if (!Object.hasOwn(RULES, category)) {
        throw new Error('Unsupported forecast category');
    }

    const rules = RULES[category];

    const validFields = [];
    const invalidFields = [];
    const missingFields = [];

    const current = {};

    for (const [field, validate] of Object.entries(rules)) {
        const value = data?.current?.[field];

        if (value === null || value === undefined) {
            missingFields.push(field);
            current[field] = null;

        } else if (!validate(value)) {
            invalidFields.push(field);
            current[field] = null;

        } else {
            validFields.push(field);
            current[field] = value;
        }
    }

    const modelTime = Date.parse(data?.modelTime);
    const fetchedAt = Date.parse(data?.fetchedAt);

    const fresh =
        Number.isFinite(modelTime) &&
        Number.isFinite(fetchedAt) &&
        Math.abs(now - modelTime) <= MAX_AGE &&
        fetchedAt <= now &&
        now - fetchedAt <= MAX_AGE;

    const sourceValid =
        data?.available === true &&
        data?.source === SOURCES[category] &&
        data?.location === location;

    const unitsValid = Object.entries(UNITS[category])
        .every(([field, unit]) =>
            data?.units?.[field] === unit
        );

    const missingEssential = ESSENTIAL[category]
        .filter(field => !validFields.includes(field));

    const forecast = Array.isArray(data?.forecast)
        ? data.forecast.filter(item => {
            const time = Date.parse(item?.time);

            return Number.isFinite(time) &&
                time >= now &&
                time < now + 24 * 60 * 60 * 1000;
        })
        : [];

    let status = 'COMPLETE';

    if (!sourceValid) {
        status = 'UNAVAILABLE';
    } else if (!fresh) {
        status = 'STALE';
    } else if (!unitsValid) {
        status = 'INVALID_UNITS';
    } else if (missingEssential.length > 0) {
        status = 'INCOMPLETE';
    } else if (
        missingFields.length > 0 ||
        invalidFields.length > 0
    ) {
        status = 'PARTIAL';
    }

    return {
        category,
        location,
        status,
        fresh,
        sourceValid,
        unitsValid,

        essentialAvailable:
            sourceValid &&
            fresh &&
            unitsValid &&
            missingEssential.length === 0,

        coverage: Math.round(
            validFields.length /
            Object.keys(rules).length * 100
        ),

        validFields,
        missingFields,
        invalidFields,
        missingEssential,
        forecastHours: new Set(
            forecast.map(item => Date.parse(item.time))
        ).size,

        current
    };
}