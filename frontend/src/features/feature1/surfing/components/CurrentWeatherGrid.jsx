
import React from 'react';
import {
    CloudSun, Thermometer, Wind, Droplets,
    Waves, Timer, CloudRain, Eye, Compass,
    Navigation, Sun, Cloud, RefreshCw
} from 'lucide-react';

const WEATHER = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Heavy drizzle',
    61: 'Light rain',
    63: 'Rain',
    65: 'Heavy rain',
    80: 'Rain showers',
    81: 'Rain showers',
    82: 'Heavy showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm',
    99: 'Thunderstorm'
};

function formatValue(value, unit = '') {
    return Number.isFinite(value)
        ? `${Number(value.toFixed(2))}${unit ? ' ' + unit : ''}`
        : 'Unavailable';
}

export default function CurrentWeatherGrid({ data }) {
    const w = data?.weather?.current || {};
    const m = data?.marine?.current || {};

    const parameterKeys = {
        'Temperature': 'temperature',
        'Weather': 'weatherCode',
        'Wind Speed': 'windSpeed',
        'Humidity': 'humidity',
        'Wave Height': 'waveHeight',
        'Wave Period': 'wavePeriod',
        'Rainfall': 'precipitation',
        'Visibility': 'visibility',
        'Wind Direction': 'windDirection',
        'Wind Gust': 'windGust',
        'Sea Temperature': 'seaTemperature',
        'UV Index': 'uvIndex',
        'Swell Height': 'swellWaveHeight',
        'Ocean Current': 'currentVelocity',
        'Cloud Cover': 'cloudCover',
        'Feels Like': 'feelsLike',
        'Wave Direction': 'waveDirection',
        'Swell Period': 'swellPeriod',
        'Swell Direction': 'swellDirection',
        'Current Direction': 'currentDirection'
    };

    const getAssessment = label =>
        data?.parameterAssessments?.[parameterKeys[label]] || {
            status: 'neutral',
            label: 'Unavailable',
            reason: 'Validated assessment unavailable.'
        };

    const metrics = [
        ['Temperature', w.temperature, '°C', Thermometer, '#ea580c'],
        ['Weather', WEATHER[w.weatherCode] || 'Unavailable', '', CloudSun, '#d97706'],
        ['Wind Speed', w.windSpeed, 'km/h', Wind, '#0891b2'],
        ['Humidity', w.humidity, '%', Droplets, '#2563eb'],
        ['Wave Height', m.waveHeight, 'm', Waves, '#0d9488'],
        ['Wave Period', m.wavePeriod, 's', Timer, '#7c3aed'],
        ['Rainfall', w.precipitation, 'mm', CloudRain, '#2563eb'],
        ['Visibility', Number.isFinite(w.visibility) ? w.visibility / 1000 : null, 'km', Eye, '#64748b'],
        ['Wind Direction', w.windDirection, '°', Compass, '#0891b2'],
        ['Wind Gust', w.windGust, 'km/h', Wind, '#0e7490'],
        ['Sea Temperature', m.seaTemperature, '°C', Thermometer, '#ea580c'],
        ['UV Index', w.uvIndex, '', Sun, '#d97706'],
        ['Swell Height', m.swellWaveHeight, 'm', Waves, '#0d9488'],
        ['Ocean Current', m.currentVelocity, 'km/h', Navigation, '#2563eb'],
        ['Cloud Cover', w.cloudCover, '%', Cloud, '#64748b'],
        ['Feels Like', w.feelsLike, '°C', Thermometer, '#ea580c'],
        ['Wave Direction', m.waveDirection, '°', Compass, '#0d9488'],
        ['Swell Period', m.swellPeriod, 's', Timer, '#7c3aed'],
        ['Swell Direction', m.swellDirection, '°', Compass, '#0891b2'],
        ['Current Direction', m.currentDirection, '°', Navigation, '#2563eb']
    ];

    const updated = data?.generatedAt
        ? new Date(data.generatedAt).toLocaleString('en-GB', {
            timeZone: 'Asia/Dhaka'
        })
        : 'Unavailable';

    return (
        <section className="sf-panel sf-current-weather">
            <div className="sf-current-heading">
                <div>
                    <h2>
                        <CloudSun size={25} />
                        Current Weather Conditions
                    </h2>
                    <p>{data?.beach?.name || 'Selected beach'}</p>
                </div>

                <span className="sf-current-updated">
                    <RefreshCw size={13} />
                    Retrieved: {updated} BST
                </span>
            </div>

            {data?.advisory?.status === 'AVOID_WATER_ACTIVITY' && (
    <div className="sf-overall-warning sf-overall-danger">
        <strong>Danger - Avoid Water Activities</strong>
        <p>
            A severe official warning or thunderstorm
            has been detected.
        </p>
    </div>
)}

{data?.advisory?.status === 'OFFICIAL_WEATHER_ADVISORY' && (
    <div className="sf-overall-warning sf-overall-caution">
        <strong>Official Weather Advisory</strong>
        <p>
            Follow the active BMD warning and local
            beach restrictions.
        </p>
    </div>
)}

{data?.advisory?.status === 'INSUFFICIENT_DATA' && (
    <div className="sf-overall-warning sf-overall-neutral">
        <strong>Incomplete Safety Information</strong>
        <p>Required forecast or warning data is unavailable.</p>
    </div>
)}

<div className="sf-colour-legend">
    <span style={{background: '#15803d'}}>
        Favourable parameter
    </span>
    <span style={{background: '#b91c1c'}}>
        Hazard
    </span>
    <span style={{background: '#b45309'}}>
        Caution
    </span>
    <span style={{background: '#475569'}}>
        Informational
    </span>
</div>

<div className="sf-current-grid">
                {metrics.map(([label, value, unit, Icon, color]) => (
                    <article className={`sf-current-card sf-assessment-${getAssessment(label).status}`} key={label}>
                        <div
                            className="sf-current-icon"
                            style={{
                                color,
                                backgroundColor: `${color}12`
                            }}
                        >
                            <Icon size={30} strokeWidth={1.8} />
                        </div>

                        <strong>
                            {typeof value === 'string'
                                ? value
                                : formatValue(value, unit)}
                        </strong>

                        <span>{label}</span>

<div className="sf-assessment-label">
    {getAssessment(label).label}
</div>

<small className="sf-assessment-reason">
    {getAssessment(label).reason}
</small>
                    </article>
                ))}
            </div>

            <p className="sf-current-source">
                Source: {data?.weather?.source || 'Open-Meteo Weather API'}
                {' | '}
                {data?.marine?.source || 'Open-Meteo Marine API'}
            </p>
        </section>
    );
}
