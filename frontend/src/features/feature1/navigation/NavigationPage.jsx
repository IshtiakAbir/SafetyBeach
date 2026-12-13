import useCurrentLocation from './hooks/useCurrentLocation.js';
import './navigation.css';
import React, { useState } from 'react';
import {
    Map,
    Navigation,
    Route,
    Clock,
    MapPin,
    ArrowDownUp,
    Loader2,
    LocateFixed,
    AlertCircle
} from 'lucide-react';

import LocationSearch from './components/LocationSearch.jsx';
import NavigationMap from './components/NavigationMap.jsx';

import {
    fetchDrivingRoute,
    fetchNearbyFacilities
} from './services/navigationApi.js';

export default function NavigationPage() {

    const {
        locating,
        locationError,
        getCurrentLocation
    } = useCurrentLocation();
    const [origin, setOrigin] = useState(null);
    const [destination, setDestination] = useState(null);
    const [route, setRoute] = useState(null);
    const [facilities, setFacilities] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [facilityError, setFacilityError] = useState('');
    const [facilitiesLoaded, setFacilitiesLoaded] = useState(false);

    const resetResults = () => {
        setRoute(null);
        setFacilities([]);
        setError('');
        setFacilityError('');
        setFacilitiesLoaded(false);
    };

    const selectOrigin = location => {
        setOrigin(location);
        resetResults();
    };

    const selectDestination = location => {
        setDestination(location);
        resetResults();
    };

    const handleCurrentLocation = async () => {
        if (locating || loading) return;

        try {
            const location = await getCurrentLocation();
            selectOrigin(location);
        } catch {
            // Error displayed by the location hook.
        }
    };

    const swapLocations = () => {
        setOrigin(destination);
        setDestination(origin);
        resetResults();
    };

    const handleFindRoute = async () => {
        if (!origin || !destination || loading || locating) return;

        if (
            origin.latitude === destination.latitude &&
            origin.longitude === destination.longitude
        ) {
            setError('Select two different locations.');
            return;
        }

        resetResults();
        setLoading(true);

        try {
            const result = await fetchDrivingRoute(
                origin,
                destination
            );

            setRoute(result);

            try {
                const nearby = await fetchNearbyFacilities(
                    destination.latitude,
                    destination.longitude,
                    5
                );

                setFacilities(nearby);
                setFacilitiesLoaded(true);

            } catch (err) {
                setFacilityError(
                    'Nearby facility information is unavailable.'
                );
            }

        } catch (err) {
            setError(
                err.message || 'Unable to calculate route.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="sb-nav-page">

            <header className="sb-nav-header">
                <div className="sb-nav-header-icon">
                    <Map size={30} />
                </div>

                <div>
                    <span className="sb-nav-eyebrow">
                        SAFETYBEACH TRAVEL TOOLS
                    </span>

                    <h1>Map Directions & Navigation</h1>

                    <p>
                        Explore destinations and plan your journey
                        with interactive maps and road-route estimates.
                    </p>
                </div>
            </header>

            <div className="sb-nav-layout">

                <aside className="sb-nav-sidebar">

                    <section className="sb-nav-card">

                        <h2>Plan your journey</h2>

                        <button
                            type="button"
                            className="sb-nav-gps"
                            disabled={locating || loading}
                            onClick={handleCurrentLocation}
                        >
                            {locating
                                ? <Loader2 size={18} />
                                : <LocateFixed size={18} />
                            }

                            {locating
                                ? 'Finding location...'
                                : 'Use My Current Location'
                            }
                        </button>

                        <p className="sb-nav-search-note">
                            Optional location access. Map providers
                            may receive location-related requests.
                            Find Route sends selected coordinates
                            to the routing provider.
                        </p>

                        {locationError && (
                            <p className="sb-nav-error" role="alert">
                                {locationError}
                            </p>
                        )}

                        <LocationSearch
                            key={`origin-${origin?.id || 'empty'}`}
                            label="Starting location"
                            placeholder="Search starting point"
                            selected={origin}
                            onSelect={selectOrigin}
                            disabled={loading || locating}
                        />

                        <button
                            type="button"
                            className="sb-nav-swap"
                            onClick={swapLocations}
                            disabled={loading || locating || !origin || !destination}
                        >
                            <ArrowDownUp size={17} />
                            Swap locations
                        </button>

                        <LocationSearch
                            key={`destination-${destination?.id || 'empty'}`}
                            label="Destination"
                            placeholder="Search destination"
                            selected={destination}
                            onSelect={selectDestination}
                            disabled={loading || locating}
                        />

                        <div className="sb-nav-mode">
                            <Route size={18} />
                            Road route
                        </div>

                        <button
                            type="button"
                            className="sb-nav-primary"
                            disabled={
                                loading ||
                                !origin ||
                                !destination
                            }
                            onClick={handleFindRoute}
                        >
                            {loading
                                ? <Loader2 size={20} />
                                : <Navigation size={20} />
                            }

                            {loading
                                ? 'Calculating route...'
                                : 'Find Route'
                            }
                        </button>

                        {error && (
                            <p className="sb-nav-error" role="alert">
                                <AlertCircle size={17} />
                                {error}
                            </p>
                        )}

                    </section>

                    {route && (
                        <section className="sb-nav-card">

                            <h2>Journey overview</h2>

                            <div className="sb-nav-stat-grid">

                                <div className="sb-nav-stat">
                                    <Route size={22} />
                                    <small>Distance</small>
                                    <strong>
                                        {route.distanceKm} km
                                    </strong>
                                </div>

                                <div className="sb-nav-stat">
                                    <Clock size={22} />
                                    <small>Estimated time</small>
                                    <strong>
                                        {route.durationMinutes} min
                                    </strong>
                                </div>

                            </div>

                            <p className="sb-nav-search-note">
                                Source: {route.provider}.
                                Estimates do not include live traffic.
                            </p>

                        </section>
                    )}

                </aside>

                <section className="sb-nav-map-section">

                    <NavigationMap
                        origin={origin}
                        destination={destination}
                        route={route}
                        facilities={facilities}
                    />

                    <div className="sb-nav-legend">
                        <span>
                            <i style={{background: '#2563eb'}} />
                            Starting point
                        </span>

                        <span>
                            <i style={{background: '#dc2626'}} />
                            Destination
                        </span>

                        <span>
                            <i style={{background: '#64748b'}} />
                            Facility record
                        </span>
                    </div>

                    {route && (
                        <section className="sb-nav-card">

                            <h2>Route overview</h2>

                            <div className="sb-nav-directions">

                                {(route.steps || []).map((step, index) => (
                                    <div
                                        className="sb-nav-direction"
                                        key={index}
                                    >
                                        <span>{index + 1}</span>

                                        <div>
                                            <strong>
                                                {step.maneuver || 'Continue'}
                                                {' '}
                                                {step.modifier || ''}
                                            </strong>

                                            <small>
                                                {step.road || 'Unnamed road'}
                                            </small>
                                        </div>

                                        <small>
                                            {Math.round(step.distanceMeters)} m
                                        </small>
                                    </div>
                                ))}

                            </div>

                        </section>
                    )}

                    {route && (
                        <section className="sb-nav-card">

                            <h2>Nearby facilities</h2>

                            <p className="sb-nav-search-note">
                                Facility records within 5 km of the
                                destination. Availability is not
                                independently verified.
                            </p>

                            {facilityError && (
                                <p className="sb-nav-error">
                                    {facilityError}
                                </p>
                            )}

                            {facilitiesLoaded &&
                                facilities.length === 0 && (
                                    <p className="sb-nav-empty">
                                        No non-sample facility records
                                        found nearby.
                                    </p>
                            )}

                            {facilities.map(facility => (
                                <div
                                    className="sb-nav-facility"
                                    key={facility.id}
                                >
                                    <MapPin size={20} />

                                    <div>
                                        <strong>{facility.name}</strong>
                                        <small>
                                            {facility.type}
                                        </small>
                                        <small>
                                            {facility.distanceKm} km
                                            straight-line distance
                                        </small>
                                    </div>
                                </div>
                            ))}

                        </section>
                    )}

                </section>

            </div>

            <p className="sb-nav-disclaimer">
                Route information is for journey planning.
                Road access, local restrictions and emergency
                facility availability may change.
            </p>

        </main>
    );
}


