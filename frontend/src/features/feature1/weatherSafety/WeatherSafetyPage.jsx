import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    CloudSun, Waves, ShieldCheck,
    RefreshCw, ArrowLeft, AlertTriangle
} from 'lucide-react';

import api from '../../../services/api.js';
import ForecastPanel from './components/ForecastPanel.jsx';
import BeachComparison from './components/BeachComparison.jsx';
import './weatherSafety.css';

const BEACHES = [
    "Cox's Bazar",
    "Kuakata",
    "Saint Martin"
];

const WEATHER_METRICS = [
    ['temperature', 'Temperature', '°C'],
    ['feelsLike', 'Feels Like', '°C'],
    ['humidity', 'Humidity', '%'],
    ['windSpeed', 'Wind Speed', 'km/h'],
    ['windGust', 'Wind Gust', 'km/h'],
    ['windDirection', 'Wind Direction', '°'],
    ['precipitation', 'Precipitation', 'mm'],
    ['visibility', 'Visibility', 'm'],
    ['uvIndex', 'UV Index', ''],
    ['cloudCover', 'Cloud Cover', '%']
];

const MARINE_METRICS = [
    ['waveHeight', 'Wave Height', 'm'],
    ['wavePeriod', 'Wave Period', 's'],
    ['waveDirection', 'Wave Direction', '°'],
    ['windWaveHeight', 'Wind Wave Height', 'm'],
    ['swellWaveHeight', 'Swell Height', 'm'],
    ['swellPeriod', 'Swell Period', 's'],
    ['swellDirection', 'Swell Direction', '°'],
    ['currentVelocity', 'Ocean Current', 'km/h'],
    ['currentDirection', 'Current Direction', '°'],
    ['seaLevel', 'Modelled Sea Level', 'm'],
    ['seaTemperature', 'Sea Temperature', '°C']
];

const STATUS_LABELS = {
    HIGH_RISK: 'High Risk',
    AVOID: 'Avoid Activity',
    CAUTION: 'Caution',
    LIMITED_WEATHER_ASSESSMENT: 'Limited Assessment',
    INSUFFICIENT_DATA: 'Insufficient Data',
    LOCAL_SAFETY_UNVERIFIED: 'No Detected Weather Hazard'
};

function formatTime(value) {
    if (!value || !Number.isFinite(Date.parse(value))) {
        return 'Unavailable';
    }

    return new Date(value).toLocaleString('en-GB', {
        timeZone: 'Asia/Dhaka'
    });
}

function Status({ value }) {
    return (
        <span className={`ws-status ws-${String(value).toLowerCase()}`}>
            {STATUS_LABELS[value] || value || 'Unavailable'}
        </span>
    );
}

function MetricPanel({ title, icon, metrics, quality, source }) {
    const fresh = source?.available === true &&
        quality?.fresh &&
        quality?.sourceValid &&
        quality?.unitsValid;

    return (
        <section className="ws-panel">
            <h2>{icon} {title}</h2>

            <div className="ws-metric-grid">
                {metrics.map(([key, label, unit]) => {
                    const value = quality?.current?.[key];

                    return (
                        <div className="ws-metric" key={key}>
                            <span>{label}</span>

                            <strong>
                                {fresh && Number.isFinite(value)
                                    ? `${value} ${unit}`
                                    : 'Unavailable'}
                            </strong>
                        </div>
                    );
                })}
            </div>

            <p className="ws-muted">
                Source: {source?.source || 'Unavailable'}
                {' | '}Model time: {formatTime(source?.modelTime)} BST
                {' | '}Data quality: {quality?.status || 'Unknown'}
            </p>
        </section>
    );
}

export default function WeatherSafetyPage() {
    const [selected, setSelected] = useState(BEACHES[0]);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refresh, setRefresh] = useState(0);
    const [updated, setUpdated] = useState(null);

    useEffect(() => {
        let active = true;
        let running = false;

        async function load() {
            if (running) return;
            running = true;

            setLoading(true);
            setError('');
            setResults([]);

            try {
                const response = await api.get(
                    '/feature1/weather/assessment'
                );

                if (
                    !response.success ||
                    !Array.isArray(response.data)
                ) {
                    throw new Error('Invalid assessment response');
                }

                if (active) {
                    setResults(response.data);
                    setUpdated(response.generatedAt);
                }
            } catch (err) {
                if (active) {
                    setResults([]);
                    setError(
                        err.message || 'Unable to load assessment.'
                    );
                }
            } finally {
                running = false;

                if (active) setLoading(false);
            }
        }

        load();

        const timer = setInterval(load, 300000);

        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [refresh]);

    const result = results.find(
        item => item.location === selected
    );

    const official = result?.officialWarnings;

    const bulletins = [
        ...(official?.matchedWarnings || []),
        ...(official?.regionalWarnings || [])
    ];

    return (
        <main className="ws-page">

            <Link to="/dashboard/feature1" className="ws-back">
                <ArrowLeft size={16} /> Discover Places
            </Link>

            <header className="ws-hero">
                <div className="ws-eyebrow">
                    SAFETYBEACH INTELLIGENCE
                </div>

                <h1>Weather & Marine Safety</h1>

                <p>
                    Explore coastal weather, marine forecasts
                    and official weather advisories.
                </p>

                <div className="ws-controls">
                    <select
                        value={selected}
                        onChange={e => setSelected(e.target.value)}
                        aria-label="Select beach"
                    >
                        {BEACHES.map(beach => (
                            <option key={beach}>{beach}</option>
                        ))}
                    </select>

                    <button
                        type="button"
                        disabled={loading}
                        onClick={() => setRefresh(v => v + 1)}
                    >
                        <RefreshCw size={16} />
                        Refresh Conditions
                    </button>
                </div>

                <small>
                    Automatic refresh every 5 minutes
                </small>
            </header>

            {loading && (
                <section className="ws-panel" role="status">
                    Retrieving latest forecast data...
                </section>
            )}

            {error && (
                <section className="ws-panel ws-error" role="alert">
                    <AlertTriangle size={20} />
                    {error}
                </section>
            )}

            {!loading && !error && result && (
                <>
                    <section className="ws-panel">
                        <div className="ws-section-heading">
                            <h2>
                                <ShieldCheck size={22} />
                                Activity Recommendations
                            </h2>

                            <Status value={result.weatherStatus} />
                        </div>

                        <p className="ws-muted">
                            {selected} · Updated {formatTime(updated)} BST
                        </p>

                        <div className="ws-activity-grid">
                            {(result.activities || []).map(activity => (
                                <article
                                    className="ws-activity-card"
                                    key={activity.activity}
                                >
                                    <h3>{activity.activity}</h3>

                                    <Status value={activity.status} />

                                    <p>{activity.message}</p>
                                </article>
                            ))}
                        </div>

                        <details className="ws-details">
                            <summary>Assessment explanation</summary>

                            <ul>
                                {(result.reasons || []).map(
                                    (reason, index) => (
                                        <li key={index}>{reason}</li>
                                    )
                                )}
                            </ul>
                        </details>
                    </section>

                    <section className="ws-panel">
                        <h2>
                            <AlertTriangle size={21} />
                            Official Weather Bulletins
                        </h2>

                        <p className="ws-muted">
                            Bangladesh Meteorological Department
                        </p>

                        {official?.feedStatus !== 'FEED_RETRIEVED' && (
                            <p className="ws-error">
                                Official feed could not be fully checked.
                            </p>
                        )}

                        {bulletins.length === 0 && (
                            <p>
                                No relevant current bulletin found
                                in the retrieved feed.
                                Coverage is not guaranteed.
                            </p>
                        )}

                        {bulletins.map((alert, index) => (
                            <article
                                className="ws-bulletin"
                                key={`${alert.identifier}-${index}`}
                            >
                                <strong>
                                    {alert.headline || alert.event}
                                </strong>

                                <p>Severity: {alert.severity}</p>
                                <p>{alert.description}</p>
                                <p>{alert.instruction}</p>

                                <small>
                                    Expires: {formatTime(alert.expires)} BST
                                </small>
                            </article>
                        ))}

                        {official?.unresolvedWarnings?.length > 0 && (
                            <p>
                                Other bulletins have unconfirmed
                                geographic relevance.
                            </p>
                        )}

                        <a
                            href="https://cap.bmd.gov.bd/bmd-cap-alerts"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ws-official-link"
                        >
                            View official BMD bulletins
                        </a>
                    </section>

                    <MetricPanel
                        title="Current Weather"
                        icon={<CloudSun size={22} />}
                        metrics={WEATHER_METRICS}
                        quality={result.dataQuality.weather}
                        source={result.weather}
                    />

                    <MetricPanel
                        title="Marine Conditions"
                        icon={<Waves size={22} />}
                        metrics={MARINE_METRICS}
                        quality={result.dataQuality.marine}
                        source={result.marine}
                    />

                    <ForecastPanel result={result} />

                    <BeachComparison
                        results={results}
                        selected={selected}
                        onSelect={setSelected}
                    />

                    <footer className="ws-source-footer">
                        Forecast-based information, not official
                        safety clearance. Follow lifeguards,
                        beach flags and official restrictions.
                        Local rip currents are not monitored.
                    </footer>
                </>
            )}
        </main>
    );
}