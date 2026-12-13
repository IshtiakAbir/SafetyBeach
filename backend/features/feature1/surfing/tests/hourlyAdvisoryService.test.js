import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHourlyAdvisories } from '../services/hourlyAdvisoryService.js';
import { matchSurfingWarnings } from '../services/surfingWarningService.js';

const HOUR = 3600000;
const now = Date.parse('2026-12-13T00:20:00.000Z');
const timestamp = value => new Date(value).toISOString();

function forecast({ weather = [], marine = [], weatherFresh = true, marineFresh = true } = {}) {
    return {
        dataAvailability: { weather: true, marine: true },
        dataQuality: {
            weather: { fresh: weatherFresh, sourceValid: true, unitsValid: true },
            marine: { fresh: marineFresh, sourceValid: true, unitsValid: true }
        },
        weather: { forecast: weather },
        marine: { forecast: marine }
    };
}

function fullHours(start, weatherChange = {}, count = 24) {
    const weather = [], marine = [];
    for (let index = 1; index <= count; index += 1) {
        const time = timestamp(start + index * HOUR);
        weather.push({ time, temperature: 27, weatherCode: weatherChange[index] ?? 0, precipitation: 0, rainProbability: 0, visibility: 10000, windSpeed: 12, windGust: 18, windDirection: 170 });
        marine.push({ time, waveHeight: 0.6, wavePeriod: 7, waveDirection: 180, swellWaveHeight: 0.4, swellPeriod: 6, swellDirection: 190, currentVelocity: 0.4, currentDirection: 90 });
    }
    return { weather, marine };
}

const healthyWarnings = { feedStatus: 'FEED_RETRIEVED', matchedWarnings: [], regionalWarnings: [], unresolvedWarnings: [] };

test('builds a 24-hour forecast and groups matching assessments', () => {
    const records = fullHours(now);
    const result = buildHourlyAdvisories(forecast(records), healthyWarnings, now);
    assert.equal(result.totalHours, 24);
    assert.equal(result.hours.length, 24);
    assert.equal(result.periods.length, 1);
    assert.equal(result.periods[0].status, 'NO_DETECTED_HAZARD');
    assert.equal(result.timezone, 'Asia/Dhaka');
});

test('splits assessment periods when a thunderstorm hazard begins', () => {
    const records = fullHours(now, { 4: 95, 5: 95 });
    const result = buildHourlyAdvisories(forecast(records), healthyWarnings, now);
    assert.deepEqual(result.periods.map(period => period.status), ['NO_DETECTED_HAZARD', 'HAZARD_WARNING', 'NO_DETECTED_HAZARD']);
    assert.match(result.periods[1].reasons[0].text, /Thunderstorm/);
    assert.equal(result.periods[1].hours, 2);
});

test('matches an official warning to every overlapping forecast hour', () => {
    const records = fullHours(now);
    const start = Math.ceil(now / HOUR) * HOUR;
    const warning = { identifier: 'BMD-1', headline: 'Coastal storm bulletin', severity: 'Moderate', effective: timestamp(start + HOUR), expires: timestamp(start + 3 * HOUR), matchType: 'AREA_NAME_MATCH' };
    const result = buildHourlyAdvisories(forecast(records), { ...healthyWarnings, matchedWarnings: [warning] }, now);
    const advisory = result.periods.find(period => period.status === 'OFFICIAL_ADVISORY');
    assert.ok(advisory);
    assert.equal(advisory.hours, 2);
    assert.equal(advisory.warnings[0].headline, warning.headline);
    assert.match(advisory.reasons[0].text, /Moderate BMD warning/);
});

test('marks missing and stale forecast inputs insufficient', () => {
    const result = buildHourlyAdvisories(forecast({ weatherFresh: false }), healthyWarnings, now);
    assert.ok(result.hours.every(hour => hour.status === 'INSUFFICIENT_DATA'));
    assert.ok(result.periods[0].reasons.some(reason => /stale/.test(reason.text)));
});

test('discloses unresolved warnings and unavailable warning feed', () => {
    const records = fullHours(now);
    const start = Math.ceil(now / HOUR) * HOUR;
    const warning = { identifier: 'BMD-X', event: 'Coastal bulletin', severity: 'Unknown', effective: timestamp(start), expires: timestamp(start + 4 * HOUR) };
    const warnings = { feedStatus: 'PARTIAL_FEED', matchedWarnings: [], regionalWarnings: [], unresolvedWarnings: [warning] };
    const result = buildHourlyAdvisories(forecast(records), warnings, now);
    assert.equal(result.periods[0].status, 'INSUFFICIENT_DATA');
    assert.ok(result.periods[0].reasons.some(reason => /unconfirmed beach relevance/.test(reason.text)));
    assert.ok(result.periods[0].reasons.some(reason => /PARTIAL_FEED/.test(reason.text)));
});

test('includes upcoming official bulletins in their future validity window', () => {
    const start = Math.ceil(now / HOUR) * HOUR;
    const warning = {
        identifier: 'BMD-FUTURE', language: 'en', event: 'Gale', headline: 'Future coastal warning', severity: 'Severe', messageType: 'Alert',
        effective: timestamp(start + 2 * HOUR), expires: timestamp(start + 5 * HOUR),
        areas: [{ description: "Cox's Bazar" }]
    };
    const matched = matchSurfingWarnings({ name: "Cox's Bazar", district: "Cox's Bazar" }, { status: 'FEED_RETRIEVED', upcomingBulletins: [warning] }, now);
    assert.equal(matched.matchedWarnings[0].identifier, warning.identifier);
    const records = fullHours(now);
    const result = buildHourlyAdvisories(forecast(records), { ...healthyWarnings, matchedWarnings: matched.matchedWarnings }, now);
    const futureWarning = result.periods.find(period => period.status === 'HAZARD_WARNING');
    assert.ok(futureWarning);
    assert.equal(futureWarning.hours, 3);
    assert.equal(futureWarning.warnings[0].headline, 'Future coastal warning');
});

test('builds separate daily periods across Bangladesh midnight for two-day forecasts', () => {
    const records = fullHours(now, {}, 48);
    const result = buildHourlyAdvisories(forecast(records), healthyWarnings, now, { hours: 48 });
    assert.equal(result.totalHours, 48);
    assert.equal(result.days[0].date, '2026-12-13');
    assert.equal(result.days[1].date, '2026-12-14');
    assert.equal(result.days[0].hours.at(-1).end, result.days[1].hours[0].start);
    assert.equal(result.days[0].hours.length, 17);
    assert.equal(result.days[1].hours.length, 24);
    assert.equal(result.days[1].periods[0].status, 'NO_DETECTED_HAZARD');
});

test('calendar-day mode returns exactly 24 midnight-to-midnight slots for Today and Tomorrow', () => {
    const dayStart = Date.parse('2026-12-12T18:00:00.000Z');
    const records = fullHours(now, {}, 48);
    const result = buildHourlyAdvisories(forecast(records), healthyWarnings, now, { hours: 48, calendarDays: 2 });
    assert.equal(result.totalHours, 48);
    assert.deepEqual(result.days.map(day => day.date), ['2026-12-13', '2026-12-14']);
    assert.ok(result.days.every(day => day.hours.length === 24));
    assert.equal(result.days[0].start, timestamp(dayStart));
    assert.equal(result.days[0].end, timestamp(dayStart + 24 * HOUR));
    assert.equal(result.days[0].hours[0].status, 'INSUFFICIENT_DATA');
    assert.match(result.days[0].hours[0].reasons[0].text, /elapsed/);
});

test('a warning valid for both full days is retained on all 48 timeline hours', () => {
    const records = fullHours(now, {}, 48);
    const dayStart = Date.parse('2026-12-12T18:00:00.000Z');
    const warning = { identifier: 'BMD-ALL-DAY', headline: 'Coastal warning', severity: 'Moderate', effective: timestamp(dayStart), expires: timestamp(dayStart + 48 * HOUR), matchType: 'AREA_NAME_MATCH' };
    const result = buildHourlyAdvisories(forecast(records), { ...healthyWarnings, matchedWarnings: [warning] }, now, { hours: 48, calendarDays: 2 });
    assert.ok(result.days.every(day => day.hours.length === 24));
    assert.ok(result.hours.every(hour => hour.status === 'OFFICIAL_ADVISORY'));
    assert.ok(result.days.every(day => day.hours.every(hour => hour.warnings[0]?.identifier === warning.identifier)));
});

test('invalid hourly values are reported and assessed as insufficient', () => {
    const records = fullHours(now, {}, 24);
    records.weather[0].windDirection = 361;
    records.marine[0].waveHeight = -0.1;
    const result = buildHourlyAdvisories(forecast(records), healthyWarnings, now);
    assert.equal(result.hours[0].status, 'INSUFFICIENT_DATA');
    assert.match(result.hours[0].reasons.find(reason => reason.key.startsWith('weather-data')).text, /windDirection/);
    assert.match(result.hours[0].reasons.find(reason => reason.key.startsWith('marine-data')).text, /waveHeight/);
});

test('elapsed slots are distinct from missing future forecast', () => {
    const result = buildHourlyAdvisories(forecast(), healthyWarnings, now, {hours:48,calendarDays:2});
    assert.equal(result.hours[0].forecastAssessment, 'ELAPSED');
    assert.equal(result.hours.at(-1).forecastAssessment, 'INSUFFICIENT_DATA');
});
test('official warning does not replace independent model assessment', () => {
    const start = Math.ceil(now/HOUR)*HOUR;
    const warning = {identifier:'BMD-test',severity:'Moderate',effective:timestamp(start),expires:timestamp(start+HOUR)};
    const result = buildHourlyAdvisories(forecast(fullHours(now)), {...healthyWarnings,matchedWarnings:[warning]}, now);
    assert.equal(result.hours[0].status,'OFFICIAL_ADVISORY');
    assert.equal(result.hours[0].forecastAssessment,'NO_DETECTED_HAZARD');
});
