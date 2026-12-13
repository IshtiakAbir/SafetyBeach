import CurrentWeatherGrid from './components/CurrentWeatherGrid.jsx';
import React, { useEffect, useState } from 'react';
import { Waves, MapPin, RefreshCw, Clock3 } from 'lucide-react';
import { fetchSurfingBeaches, fetchSurfingForecast } from './services/surfingApi.js';
import AdvisoryTimeline from './components/AdvisoryTimeline.jsx';
import './surfing.css';

function formatTime(value) {
    if (!value || !Number.isFinite(Date.parse(value))) return 'Unavailable';
    return new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' });
}

export default function SurfingForecastPage() {
    const [beaches, setBeaches] = useState([]);
    const [beachId, setBeachId] = useState('');
    const [data, setData] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [loading, setLoading] = useState(true);
    const [listLoading, setListLoading] = useState(true);
    const [listError, setListError] = useState('');
    const [error, setError] = useState('');
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let active = true;
        setListLoading(true); setListError('');
        fetchSurfingBeaches().then(response => {
            if (!active) return;
            const locations = Array.isArray(response.data) ? response.data : [];
            setBeaches(locations);
            setBeachId(previous => locations.some(item => item.id === previous) ? previous : locations[0]?.id || '');
        }).catch(err => { if (active) setListError(err.message || 'Unable to load beaches.'); })
            .finally(() => { if (active) setListLoading(false); });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!beachId) { setLoading(false); setData(null); return undefined; }
        let active = true;
        setLoading(true); setError(''); setData(null);
        fetchSurfingForecast(beachId).then(response => { if (active) setData(response.data); })
            .catch(err => { if (active) setError(err.message || 'Unable to load forecast.'); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [beachId, refresh]);

    useEffect(() => {
        const timer = window.setInterval(() => setRefresh(value => value + 1), 5 * 60 * 1000);
        return () => window.clearInterval(timer);
    }, []);

    const availableDays = data?.hourlyAdvisories?.days || [];
    const activeDate = availableDays.some(day => day.date === selectedDate)
        ? selectedDate
        : availableDays[0]?.date || '';

    return <main className="sf-page">
        <header className="sf-hero">
            <div className="sf-hero-content"><span className="sf-eyebrow"><Waves size={17} /> SAFETYBEACH <i /> COASTAL CONDITIONS</span><h1>Surfing Time<br /><em>Recommendations</em></h1><p>Plan around the forecast. See changing marine conditions, weather hazards and official warnings for Bangladesh beaches.</p>
                <div className="sf-controls"><label className="sf-select"><MapPin size={18} /><select aria-label="Select beach" value={beachId} disabled={listLoading} onChange={event => setBeachId(event.target.value)}>{!beaches.length && <option value="">No beaches available</option>}{beaches.map(beach => <option key={beach.id} value={beach.id}>{beach.name}</option>)}</select></label><button className="sf-refresh" disabled={loading || !beachId} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={16} className={loading ? 'sf-spinning' : ''} />Refresh forecast</button></div>
                {data?.beach && <div className="sf-location-meta"><span><MapPin size={13} />{data.beach.name}{data.beach.district ? `, ${data.beach.district}` : ''}</span><span><Clock3 size={13} />Retrieved {formatTime(data.generatedAt)} BST</span></div>}
            </div><div className="sf-hero-art" aria-hidden="true"><div className="sf-sun"/><div className="sf-wave sf-wave-one"/><div className="sf-wave sf-wave-two"/><div className="sf-wave sf-wave-three"/><span className="sf-hero-coordinates">BAY OF BENGAL · 21°N 92°E</span></div>
        </header>

        {listLoading && <div className="sf-state" role="status">Loading beach locations…</div>}
        {listError && <div className="sf-state sf-state-error" role="alert"><p>{listError}</p><button onClick={() => window.location.reload()}>Retry</button></div>}
        {!listLoading && !listError && !beaches.length && <div className="sf-state">No beach locations are available.</div>}
        {loading && beachId && <div className="sf-state" role="status"><RefreshCw size={17} className="sf-spinning" />Retrieving the selected beach’s current forecast…</div>}
        {error && <div className="sf-state sf-state-error" role="alert"><p>{error}</p><button onClick={() => setRefresh(value => value + 1)}>Retry</button></div>}

        {data && data.beach?.id === beachId && <>
    <AdvisoryTimeline
        data={data}
        selectedDate={activeDate}
        onSelectDate={setSelectedDate}
    />

    <CurrentWeatherGrid data={data} />
</>}
    </main>;
}
