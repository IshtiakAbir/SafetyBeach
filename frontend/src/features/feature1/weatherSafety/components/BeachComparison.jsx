import React from 'react';

function metric(result, category, field, unit) {
    const quality = result?.dataQuality?.[category];

    if (
        !quality?.fresh ||
        !quality?.sourceValid ||
        !quality?.unitsValid
    ) return 'Unavailable';

    const value = quality.current?.[field];

    return Number.isFinite(value)
        ? `${value} ${unit}`
        : 'Unavailable';
}

export default function BeachComparison({
    results = [],
    selected,
    onSelect
}) {
    return (
        <section className="ws-panel">
            <h2>Compare Beaches</h2>

            <p className="ws-muted">
                Compare current forecast conditions across
                supported destinations.
            </p>

            <div className="ws-comparison-grid">
                {results.map(result => (
                    <article
                        key={result.location}
                        className={
                            'ws-comparison-card' +
                            (selected === result.location
                                ? ' ws-selected'
                                : '')
                        }
                    >
                        <h3>{result.location}</h3>

                        <div className="ws-comparison-row">
                            <span>Temperature</span>
                            <strong>
                                {metric(result, 'weather',
                                    'temperature', '°C')}
                            </strong>
                        </div>

                        <div className="ws-comparison-row">
                            <span>Wind Speed</span>
                            <strong>
                                {metric(result, 'weather',
                                    'windSpeed', 'km/h')}
                            </strong>
                        </div>

                        <div className="ws-comparison-row">
                            <span>Wave Height</span>
                            <strong>
                                {metric(result, 'marine',
                                    'waveHeight', 'm')}
                            </strong>
                        </div>

                        <div className="ws-comparison-row">
                            <span>Ocean Current</span>
                            <strong>
                                {metric(result, 'marine',
                                    'currentVelocity', 'km/h')}
                            </strong>
                        </div>

                        <div className="ws-comparison-row">
                            <span>Area-matched BMD Bulletins</span>
                            <strong>
                                {result.officialWarnings?.feedStatus
                                    === 'FEED_RETRIEVED'
                                    ? result.officialWarnings
                                        .matchedWarnings.length
                                    : 'Not fully checked'}
                            </strong>
                        </div>

                        <button
                            type="button"
                            className="ws-compare-button"
                            onClick={() => onSelect(result.location)}
                        >
                            View Conditions
                        </button>
                    </article>
                ))}
            </div>

            <p className="ws-muted">
                Forecast comparison does not establish
                which beach is safest.
            </p>
        </section>
    );
}