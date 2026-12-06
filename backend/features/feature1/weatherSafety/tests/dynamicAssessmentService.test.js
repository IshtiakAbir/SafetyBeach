import test from 'node:test';
import assert from 'node:assert/strict';
import { assessBeach } from '../services/dynamicAssessmentService.js';

const now = Date.now();
const location = "Cox's Bazar";
const timestamp = new Date(now).toISOString();

function createBeachData() {
    return {
        location,

        weather: {
            available: true,
            location,
            source: 'Open-Meteo Weather API',
            modelTime: timestamp,
            fetchedAt: timestamp,

            units: {
                temperature: 'Celsius',
                windSpeed: 'km/h',
                precipitation: 'mm',
                visibility: 'm'
            },

            current: {
                temperature: 28,
                humidity: 75,
                feelsLike: 30,
                precipitation: 0,
                weatherCode: 0,
                windSpeed: 12,
                windGust: 18,
                windDirection: 180,
                visibility: 10000,
                uvIndex: 3,
                cloudCover: 10
            },

            forecast: []
        },

        marine: {
            available: true,
            location,
            source: 'Open-Meteo Marine API',
            modelTime: timestamp,
            fetchedAt: timestamp,

            units: {
                waveHeight: 'm',
                wavePeriod: 's',
                swellWaveHeight: 'm',
                currentVelocity: 'km/h'
            },

            current: {
                waveHeight: 0.5,
                wavePeriod: 6,
                waveDirection: 180,
                windWaveHeight: 0.2,
                swellWaveHeight: 0.3,
                swellPeriod: 7,
                swellDirection: 180,
                currentVelocity: 0.5,
                currentDirection: 90,
                seaTemperature: 26,
                seaLevel: 0.2
            },

            forecast: []
        }
    };
}

function createWarnings(alerts = []) {
    return {
        available: true,
        status: 'FEED_RETRIEVED',
        currentBulletins: alerts
    };
}

function createAlert(severity = 'Severe') {
    return {
        identifier: 'TEST-001',
        language: 'en-us',
        event: 'Storm',
        severity,
        messageType: 'Alert',

        effective: new Date(
            now - 60000
        ).toISOString(),

        expires: new Date(
            now + 3600000
        ).toISOString(),

        areas: [{
            description: "Cox's Bazar"
        }]
    };
}

test('Clear weather assessment', () => {
    const result = assessBeach(
        createBeachData(), createWarnings(), now
    );

    assert.equal(
        result.weatherStatus,
        'NO_WEATHER_HAZARD_DETECTED'
    );
});

test('Thunderstorm triggers avoidance', () => {
    const data = createBeachData();
    data.weather.current.weatherCode = 95;

    const result = assessBeach(
        data, createWarnings(), now
    );

    assert.equal(result.weatherStatus, 'HIGH_RISK');

    assert.ok(
        result.activities.every(
            activity => activity.status === 'AVOID'
        )
    );
});

test('Rain triggers caution', () => {
    const data = createBeachData();
    data.weather.current.precipitation = 2;

    const result = assessBeach(
        data, createWarnings(), now
    );

    assert.equal(result.weatherStatus, 'CAUTION');
});

test('Severe BMD warning triggers avoidance', () => {
    const result = assessBeach(
        createBeachData(),
        createWarnings([createAlert()]),
        now
    );

    assert.equal(result.weatherStatus, 'HIGH_RISK');
});

test('Moderate BMD warning triggers caution', () => {
    const result = assessBeach(
        createBeachData(),
        createWarnings([createAlert('Moderate')]),
        now
    );

    assert.equal(result.weatherStatus, 'CAUTION');
});

test('Expired BMD warning is excluded', () => {
    const alert = createAlert();

    alert.expires = new Date(
        now - 1000
    ).toISOString();

    const result = assessBeach(
        createBeachData(),
        createWarnings([alert]),
        now
    );

    assert.equal(
        result.officialWarnings.matchedWarnings.length,
        0
    );
});

test('Missing essential weather data', () => {
    const data = createBeachData();
    data.weather.current.windSpeed = null;

    const result = assessBeach(
        data, createWarnings(), now
    );

    assert.equal(
        result.weatherStatus,
        'INSUFFICIENT_DATA'
    );
});

test('Stale weather data is rejected', () => {
    const data = createBeachData();

    data.weather.modelTime = new Date(
        now - 3600000
    ).toISOString();

    const result = assessBeach(
        data, createWarnings(), now
    );

    assert.equal(
        result.weatherStatus,
        'INSUFFICIENT_DATA'
    );
});

test('Missing optional data remains partial', () => {
    const data = createBeachData();
    data.weather.current.uvIndex = null;

    const result = assessBeach(
        data, createWarnings(), now
    );

    assert.equal(
        result.dataQuality.weather.status,
        'PARTIAL'
    );

    assert.equal(
        result.dataQuality.weather.essentialAvailable,
        true
    );
});

test('Marine API unavailable', () => {
    const data = createBeachData();
    data.marine = { available: false };

    const result = assessBeach(
        data, createWarnings(), now
    );

    assert.equal(
        result.dataQuality.marine.essentialAvailable,
        false
    );
});

test('Severe warning overrides missing weather', () => {
    const data = createBeachData();
    data.weather = { available: false };

    const result = assessBeach(
        data,
        createWarnings([createAlert()]),
        now
    );

    assert.equal(result.weatherStatus, 'HIGH_RISK');
});

test('BMD feed failure is disclosed', () => {
    const result = assessBeach(
        createBeachData(),
        {
            available: false,
            status: 'UNAVAILABLE',
            currentBulletins: []
        },
        now
    );

    assert.ok(
        result.reasons.includes(
            'Official warning feed could not be fully retrieved.'
        )
    );
});

test('Forecast does not grant water safety clearance', () => {
    const result = assessBeach(
        createBeachData(), createWarnings(), now
    );

    for (const activity of result.activities) {
        if (activity.activity !== 'Beach Visit') {
            assert.equal(
                activity.status,
                'LOCAL_SAFETY_UNVERIFIED'
            );
        }
    }

    assert.equal(result.localSafety.verified, false);
});