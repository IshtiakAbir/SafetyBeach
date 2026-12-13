import { assessConditions } from './parameterAssessmentService.js';
const HOUR = 60 * 60 * 1000;
const THUNDERSTORM_CODES = new Set([95, 96, 99]);
const WEATHER_CODES = new Set([0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]);
const WEATHER_RULES = { temperature: [-90, 60], feelsLike: [-90, 60], precipitation: [0], rainProbability: [0, 100], weatherCode: [0, 99], windSpeed: [0], windDirection: [0, 360], windGust: [0], visibility: [0], uvIndex: [0] };
const MARINE_RULES = { waveHeight: [0], wavePeriod: [0], waveDirection: [0, 360], windWaveHeight: [0], swellWaveHeight: [0], swellDirection: [0, 360], swellPeriod: [0], currentVelocity: [0], currentDirection: [0, 360], seaLevel: [-20, 20], seaTemperature: [-5, 50] };
const WEATHER_REQUIRED = ['temperature', 'precipitation', 'rainProbability', 'weatherCode', 'windSpeed', 'windDirection', 'windGust', 'visibility'];
const MARINE_REQUIRED = ['waveHeight', 'wavePeriod', 'waveDirection', 'swellWaveHeight', 'swellPeriod', 'swellDirection', 'currentVelocity', 'currentDirection'];
const PARAMETER_RANGES = [
    ['Wave', 'waveHeight', 'm', 'marine'], ['Wave period', 'wavePeriod', 's', 'marine'],
    ['Swell', 'swellWaveHeight', 'm', 'marine'], ['Swell period', 'swellPeriod', 's', 'marine'],
    ['Wind', 'windSpeed', 'km/h', 'weather'], ['Gust', 'windGust', 'km/h', 'weather'],
    ['Current', 'currentVelocity', 'km/h', 'marine'], ['Rain', 'precipitation', 'mm', 'weather'],
    ['Rain probability', 'rainProbability', '%', 'weather'], ['Visibility', 'visibility', 'm', 'weather']
];

function indexForecast(records) {
    const result = new Map();
    for (const record of records || []) {
        const time = Date.parse(record?.time);
        if (Number.isFinite(time)) result.set(Math.floor(time / HOUR) * HOUR, record);
    }
    return result;
}

function overlaps(warning, start, end) {
    const effective = Date.parse(warning.effective);
    const expires = Date.parse(warning.expires);
    return Number.isFinite(effective) && Number.isFinite(expires) && effective < end && expires > start;
}

function warningLabel(warning) {
    return warning.headline || warning.event || 'Official BMD weather bulletin';
}

function validRange(value, [minimum, maximum = Infinity]) {
    return Number.isFinite(value) && value >= minimum && value <= maximum;
}

function inspectRecord(record, rules, required) {
    const missing = [];
    const invalid = [];
    for (const [field, range] of Object.entries(rules)) {
        const value = record?.[field];
        if (value === null || value === undefined) {
            if (required.includes(field)) missing.push(field);
        } else if (!validRange(value, range)) invalid.push(field);
    }
    return { missing, invalid };
}

function summarizeForecast(hours) {
    return PARAMETER_RANGES.map(([label, field, unit, source]) => {
        const values = hours.map(hour => hour[source]?.[field]).filter(Number.isFinite);
        if (!values.length) return null;
        const low = Math.min(...values);
        const high = Math.max(...values);
        const format = value => Number.isInteger(value) ? value : Number(value.toFixed(1));
        return { label, unit, min: format(low), max: format(high) };
    }).filter(Boolean);
}

function assessHour(weatherRecord, marineRecord, forecast, warnings, start, now) {
    const end = start + HOUR;
    const officialWarnings = [
        ...(warnings?.matchedWarnings || []),
        ...(warnings?.regionalWarnings || [])
    ].filter(item => overlaps(item, start, end));
    const unresolvedWarnings = (warnings?.unresolvedWarnings || []).filter(item => overlaps(item, start, end));
    const weatherUsable = forecast.dataQuality?.weather?.fresh === true && forecast.dataQuality?.weather?.sourceValid === true && forecast.dataQuality?.weather?.unitsValid === true;
    const marineUsable = forecast.dataQuality?.marine?.fresh === true && forecast.dataQuality?.marine?.sourceValid === true && forecast.dataQuality?.marine?.unitsValid === true;
    const weatherIssues = inspectRecord(weatherRecord, WEATHER_RULES, WEATHER_REQUIRED);
    const marineIssues = inspectRecord(marineRecord, MARINE_RULES, MARINE_REQUIRED);
    const weatherHourValid = weatherUsable && weatherIssues.missing.length === 0 && weatherIssues.invalid.length === 0 && WEATHER_CODES.has(weatherRecord?.weatherCode);
    const marineHourValid = marineUsable && marineIssues.missing.length === 0 && marineIssues.invalid.length === 0;
    const thunderstorm = weatherUsable && THUNDERSTORM_CODES.has(weatherRecord?.weatherCode);
    const severeWarnings = officialWarnings.filter(item => ['Severe', 'Extreme'].includes(item.severity));
    const periodWarnings = officialWarnings.map(item => ({
        identifier: item.identifier, headline: warningLabel(item), severity: item.severity || 'Unknown',
        matchType: item.matchType, effective: item.effective, expires: item.expires,
        description: item.description, instruction: item.instruction
    }));
    const reasons = [];
    if (thunderstorm) reasons.push({
        key: `thunderstorm:${weatherRecord.weatherCode}`,
        text: `Thunderstorm forecast (WMO weather code ${weatherRecord.weatherCode})`,
        parameters: { weatherCode: weatherRecord.weatherCode, precipitation: weatherRecord.precipitation, rainProbability: weatherRecord.rainProbability }
    });
    for (const item of officialWarnings) reasons.push({
        key: `warning:${item.identifier}:${item.severity}:${item.matchType}`,
        text: `${item.severity || 'Official'} BMD warning: ${warningLabel(item)}${item.matchType === 'REGIONAL_ADVISORY' ? ' (regional area match)' : ''}`,
        parameters: { warningSeverity: item.severity || 'Unknown' }
    });
    if (!thunderstorm && officialWarnings.length === 0 && weatherRecord && [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherRecord.weatherCode)) reasons.push({
        key: `precipitation:${weatherRecord.weatherCode}:${weatherRecord.precipitation}:${weatherRecord.rainProbability}`,
        text: `Rain or drizzle forecast (WMO weather code ${weatherRecord.weatherCode})`,
        parameters: { weatherCode: weatherRecord.weatherCode, precipitation: weatherRecord.precipitation, rainProbability: weatherRecord.rainProbability }
    });
    if (unresolvedWarnings.length) reasons.push({
        key: 'unresolved-warning', text: `${unresolvedWarnings.length} active BMD bulletin(s) have unconfirmed beach relevance`,
        parameters: { warningCount: unresolvedWarnings.length }
    });
    const elapsed = start + HOUR <= now;
    if (!weatherHourValid) reasons.push({
        key: `weather-data:${weatherIssues.missing.join(',')}:${weatherIssues.invalid.join(',')}:${elapsed}`,
        text: elapsed && !weatherRecord
            ? 'This hour has elapsed; no validated observed weather data is available.'
            : `Weather readings missing [${weatherIssues.missing.join(', ') || 'none'}], invalid [${weatherIssues.invalid.join(', ') || 'none'}], or stale`,
        parameters: { missing: weatherIssues.missing, invalid: weatherIssues.invalid }
    });
    if (!marineHourValid) reasons.push({
        key: `marine-data:${marineIssues.missing.join(',')}:${marineIssues.invalid.join(',')}:${elapsed}`,
        text: elapsed && !marineRecord
            ? 'This hour has elapsed; no validated observed marine data is available.'
            : `Marine readings missing [${marineIssues.missing.join(', ') || 'none'}], invalid [${marineIssues.invalid.join(', ') || 'none'}], or stale`,
        parameters: { missing: marineIssues.missing, invalid: marineIssues.invalid }
    });
    if (warnings?.feedStatus !== 'FEED_RETRIEVED') reasons.push({
        key: `warning-feed:${warnings?.feedStatus || 'UNAVAILABLE'}`,
        text: `BMD warning feed status: ${warnings?.feedStatus || 'Unavailable'}`,
        parameters: { feedStatus: warnings?.feedStatus || 'UNAVAILABLE' }
    });
    if (!reasons.length) reasons.push({
        key: 'no-detected-hazard', text: 'No documented weather hazard detected; local water safety is unverified', parameters: {}
    });
    const insufficient = !weatherHourValid || !marineHourValid || warnings?.feedStatus !== 'FEED_RETRIEVED' || unresolvedWarnings.length > 0;
    const adverseWeather =
        weatherHourValid &&
        (
            [45, 48, 51, 53, 55, 56, 57,
             61, 63, 65, 66, 67, 71, 73,
             75, 77, 80, 81, 82, 85, 86]
                .includes(weatherRecord.weatherCode) ||
            weatherRecord.precipitation > 0
        );

    if (adverseWeather) {
        reasons.push({
            key: 'adverse-weather',
            text: `Adverse weather forecast: WMO code ${weatherRecord.weatherCode}, precipitation ${weatherRecord.precipitation} mm.`,
            parameters: {
                weatherCode: weatherRecord.weatherCode,
                precipitation: weatherRecord.precipitation
            }
        });
    }

    const parameterAssessments = assessConditions(
        weatherRecord,
        marineRecord,
        forecast.dataQuality
    );

    const assessments = Object.values(parameterAssessments);

    const detectedHazard = assessments.some(
        item => item.status === 'danger'
    );

    const detectedCaution = assessments.some(
        item => item.status === 'caution'
    );

    const forecastAssessment =
        elapsed ? 'ELAPSED' : detectedHazard
            ? 'HAZARD_WARNING'
            : !weatherHourValid || !marineHourValid || elapsed
                ? 'INSUFFICIENT_DATA'
                : detectedCaution
                    ? 'WEATHER_CAUTION'
                    : 'NO_DETECTED_HAZARD';

    const status = thunderstorm || severeWarnings.length
        ? 'HAZARD_WARNING'
        : officialWarnings.length
            ? 'OFFICIAL_ADVISORY'
            : insufficient
                ? 'INSUFFICIENT_DATA'
                : adverseWeather ? 'WEATHER_CAUTION' : 'NO_DETECTED_HAZARD';
    return {
        start: new Date(start).toISOString(), end: new Date(end).toISOString(), status,
        forecastAssessment, parameterAssessments, forecastReasons: Object.entries(parameterAssessments).filter(([, item]) => ['danger', 'caution'].includes(item.status)).map(([key, item]) => `${key}: ${item.label} — ${item.reason}`), reasons, warnings: periodWarnings, weather: weatherRecord || null, marine: marineRecord || null,
        localSafetyVerified: false
    };
}

function getBangladeshDate(epoch) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(epoch));
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
}

function groupPeriods(hours) {
    const periods = [];
    for (const hour of hours) {
        const previous = periods.at(-1);
        const signature = JSON.stringify({ status: hour.status, reasons: hour.reasons.map(reason => reason.key), warnings: hour.warnings.map(item => `${item.identifier}:${item.severity}:${item.matchType}`) });
        if (previous && previous.signature === signature && previous.end === hour.start) {
            previous.end = hour.end;
            previous.hours += 1;
            previous.members.push(hour);
        } else {
            periods.push({ start: hour.start, end: hour.end, status: hour.status, reasons: hour.reasons, warnings: hour.warnings, hours: 1, signature, members: [hour] });
        }
    }
    return periods.map(({ signature, members, ...period }) => ({ ...period, forecastValues: summarizeForecast(members) }));
}

function getBangladeshMidnight(epoch) {
    return Date.parse(`${getBangladeshDate(epoch)}T00:00:00+06:00`);
}

export function buildHourlyAdvisories(forecast, warnings, now = Date.now(), options = {}) {
    const totalHours = Number.isInteger(options.hours) && options.hours >= 24 && options.hours <= 48 ? options.hours : 24;
    const calendarDays = Number.isInteger(options.calendarDays) && options.calendarDays === 2;
    const weather = indexForecast(forecast.weather?.forecast);
    const marine = indexForecast(forecast.marine?.forecast);
    const firstHour = calendarDays ? getBangladeshMidnight(now) : Math.ceil(now / HOUR) * HOUR;
    const endTime = firstHour + (calendarDays ? 48 : totalHours) * HOUR;
    const hours = [];
    for (let time = firstHour; time < endTime; time += HOUR) {
        hours.push(assessHour(weather.get(time), marine.get(time), forecast, warnings, time, now));
    }
    const groupedDays = new Map();
    for (const hour of hours) {
        const date = getBangladeshDate(Date.parse(hour.start));
        if (!groupedDays.has(date)) groupedDays.set(date, []);
        groupedDays.get(date).push(hour);
    }
    const days = [...groupedDays.entries()].map(([date, dayHours]) => ({
        date, start: dayHours[0].start, end: dayHours.at(-1).end,
        hours: dayHours, periods: groupPeriods(dayHours)
    }));
    return { generatedAt: new Date(now).toISOString(), timezone: 'Asia/Dhaka', totalHours: hours.length, hours, periods: groupPeriods(hours), days, localSafetyVerified: false };
}
