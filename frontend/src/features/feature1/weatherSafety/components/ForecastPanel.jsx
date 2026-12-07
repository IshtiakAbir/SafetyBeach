import React, { useState } from 'react';

const METRICS = {
    temperature: {
        label: 'Temperature',
        unit: '°C',
        source: 'weather'
    },
    rainProbability: {
        label: 'Rain Probability',
        unit: '%',
        source: 'weather'
    },
    windSpeed: {
        label: 'Wind Speed',
        unit: 'km/h',
        source: 'weather'
    },
    windGust: {
        label: 'Wind Gust',
        unit: 'km/h',
        source: 'weather'
    },
    waveHeight: {
        label: 'Wave Height',
        unit: 'm',
        source: 'marine'
    },
    wavePeriod: {
        label: 'Wave Period',
        unit: 's',
        source: 'marine'
    },
    currentVelocity: {
        label: 'Ocean Current',
        unit: 'km/h',
        source: 'marine'
    },
    seaLevel: {
        label: 'Modelled Sea Level',
        unit: 'm',
        source: 'marine'
    }
};

function formatTime(value) {
    return new Date(value).toLocaleString('en-GB', {
        timeZone: 'Asia/Dhaka',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export default function ForecastPanel({ result }) {
    const [metric, setMetric] = useState('temperature');

    const config = METRICS[metric];

    const source = result?.[config.source];

    const quality =
        result?.dataQuality?.[config.source];

    const trusted =
        source?.available === true &&
        quality?.fresh === true &&
        quality?.sourceValid === true &&
        quality?.unitsValid === true;

    const now = Date.now();

    const rows = trusted
        ? (source.forecast || [])
            .filter(item => {
                const time = Date.parse(item.time);

                return Number.isFinite(time) &&
                    time >= now &&
                    time < now + 86400000;
            })
            .sort((a, b) =>
                Date.parse(a.time) - Date.parse(b.time)
            )
        : [];

    function validValue(value) {
        if (!Number.isFinite(value)) return false;

        if (metric === 'rainProbability') {
            return value >= 0 && value <= 100;
        }

        if (
            metric === 'temperature' ||
            metric === 'seaLevel'
        ) return true;

        return value >= 0;
    }

    const values = rows
        .map(item => item[metric])
        .filter(validValue);

    const min = values.length
        ? Math.min(...values)
        : 0;

    const max = values.length
        ? Math.max(...values)
        : 0;

    return (
        <section className="ws-panel">
            <h2>24-Hour Forecast</h2>

            <p className="ws-muted">
                {result?.location} · Bangladesh Standard Time
            </p>

            <select
                className="ws-forecast-select"
                value={metric}
                onChange={e => setMetric(e.target.value)}
                aria-label="Forecast measurement"
            >
                {Object.entries(METRICS).map(
                    ([key, item]) => (
                        <option key={key} value={key}>
                            {item.label}
                        </option>
                    )
                )}
            </select>

            {values.length > 0 ? (
                <>
                    <div className="ws-forecast-summary">
                        <span>
                            Minimum: {min.toFixed(2)} {config.unit}
                        </span>

                        <span>
                            Maximum: {max.toFixed(2)} {config.unit}
                        </span>

                        <span>
                            Available: {values.length} hours
                        </span>
                    </div>

                    <div className="ws-forecast-scroll">
                        {rows.map(item => {
                            const value = item[metric];
                            const valid = validValue(value);

                            const height = valid
                                ? 12 + (
                                    (value - min) /
                                    (max - min || 1)
                                ) * 88
                                : 0;

                            return (
                                <div
                                    className="ws-forecast-column"
                                    key={item.time}
                                >
                                    <strong>
                                        {valid
                                            ? `${value} ${config.unit}`
                                            : 'N/A'}
                                    </strong>

                                    <div className="ws-bar-track">
                                        <div
                                            className="ws-bar-fill"
                                            style={{
                                                height: `${height}%`
                                            }}
                                        />
                                    </div>

                                    <small>
                                        {formatTime(item.time)}
                                    </small>
                                </div>
                            );
                        })}
                    </div>

                    <p className="ws-muted">
                        Source: {source.source}.
                        Bars represent relative forecast values,
                        not safety levels.
                    </p>
                </>
            ) : (
                <p>Recent forecast data unavailable.</p>
            )}
        </section>
    );
}