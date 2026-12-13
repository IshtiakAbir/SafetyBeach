import React from 'react';
import { Clock3, ShieldAlert, TriangleAlert, CircleHelp } from 'lucide-react';

const STATUS = {
    ELAPSED: { label: 'Elapsed hour', short: 'Elapsed', tone: 'elapsed', icon: Clock3 },
    WEATHER_CAUTION: {
        label: 'Adverse Weather',
        short: 'Weather Caution',
        tone: 'warning',
        icon: TriangleAlert
    },
    HAZARD_WARNING: { label: 'Danger — Avoid Water Activities', short: 'Danger', tone: 'danger', icon: ShieldAlert },
    OFFICIAL_ADVISORY: { label: 'Weather Warning', short: 'Weather Warning', tone: 'warning', icon: TriangleAlert },
    NO_DETECTED_HAZARD: { label: 'No Detected Weather Hazard', short: 'No Detected Hazard', tone: 'clear', icon: CircleHelp },
    INSUFFICIENT_DATA: { label: 'Insufficient Data', short: 'Insufficient', tone: 'neutral', icon: CircleHelp }
};

function formatTime(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Unavailable';
    return new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
}

function formatDate(value) {
    const date = new Date(`${value}T12:00:00+06:00`);
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function hourDetails(hour) {
    const values = [];
    const weather = hour.weather || {};
    const marine = hour.marine || {};
    if (Number.isFinite(weather.weatherCode)) values.push(`WMO weather code ${weather.weatherCode}`);
    for (const [label, value, unit] of [['wave', marine.waveHeight, 'm'], ['wave period', marine.wavePeriod, 's'], ['wave direction', marine.waveDirection, '°'], ['swell', marine.swellWaveHeight, 'm'], ['swell period', marine.swellPeriod, 's'], ['swell direction', marine.swellDirection, '°'], ['wind', weather.windSpeed, 'km/h'], ['wind direction', weather.windDirection, '°'], ['gust', weather.windGust, 'km/h'], ['current', marine.currentVelocity, 'km/h'], ['current direction', marine.currentDirection, '°'], ['rain', weather.precipitation, 'mm'], ['rain probability', weather.rainProbability, '%'], ['visibility', weather.visibility, 'm']]) if (Number.isFinite(value)) values.push(`${label} ${value} ${unit}`);
    return values;
}

function tooltip(hour) {
    const status = STATUS[hour.forecastAssessment] || STATUS.INSUFFICIENT_DATA;
    return [`${formatTime(hour.start)}–${formatTime(hour.end)} BST`, status.label, ...hourDetails(hour), ...(hour.forecastReasons || []), ...(hour.reasons || []).map(reason => reason.text), ...(hour.warnings || []).map(warning => `${warning.severity}: ${warning.headline}`)].join('\n');
}

export default function AdvisoryTimeline({ data, selectedDate, onSelectDate }) {
    const days = data?.hourlyAdvisories?.days || [];
    const day = days.find(item => item.date === selectedDate) || days[0];
    const hours = day?.hours || [];
    return <section className="sf-recommendations" aria-labelledby="sf-daily-title">
        <div className="sf-recommendation-heading"><div><span className="sf-kicker">FULL-DAY FORECAST · BANGLADESH STANDARD TIME</span><h2 id="sf-daily-title">Hourly Weather & Marine Assessment</h2><p>{day ? `${formatDate(day.date)} · ` : ''}Assessment is limited to validated forecasts and official warnings. It does not certify local water safety.</p></div><span className="sf-period-count">{hours.length} hourly slots</span></div>
        <div className="sf-day-picker">{days.map((item, index) => <button type="button" key={item.date} className={`sf-day-button ${day?.date === item.date ? 'is-selected' : ''}`} onClick={() => onSelectDate(item.date)}><strong>{index === 0 ? 'Today' : 'Tomorrow'}</strong><span>{formatDate(item.date)}</span></button>)}</div>
        <div className="sf-timeline-visual" aria-label="24-hour assessment timeline"><div className="sf-hour-segments">{hours.map(hour => <span key={hour.start} className={`sf-hour-segment sf-${STATUS[hour.forecastAssessment]?.tone || 'neutral'}`} title={tooltip(hour)} aria-label={tooltip(hour)} role="img" tabIndex={0} />)}</div><div className="sf-time-axis"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div></div>
        <div className="sf-timeline-legend" aria-label="Assessment legend">{Object.entries(STATUS).filter(([key]) => key !== 'OFFICIAL_ADVISORY').map(([key, item]) => <span key={key}><i className={`sf-legend-dot sf-${item.tone}`} />{item.short}</span>)}</div>
        </section>;
}
