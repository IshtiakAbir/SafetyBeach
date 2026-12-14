import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Route,
  MapPin,
  Clock,
  Navigation,
  ArrowRightLeft,
  Footprints,
  Bike,
  Car,
  Bus,
  Ship,
  Compass,
  Bookmark,
  Star,
  Trash2,
  Plus,
  Sparkles,
  ExternalLink,
  ListChecks,
  X,
} from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Loader from '../../../components/ui/Loader';
import {
  fetchTravelPoints,
  createTravelPoint,
  calculateTravelDistance,
  calculateMultiStopTrip,
  fetchNearbyFacilities,
  fetchSavedRoutes,
  saveRouteToHistory,
  toggleSavedRouteFavorite,
  deleteSavedRoute,
} from '../services/travelApi';

const MODE_OPTIONS = [
  { id: 'walking', label: 'Walking', icon: Footprints },
  { id: 'bicycle', label: 'Bicycle', icon: Bike },
  { id: 'cng', label: 'CNG Auto', icon: Navigation },
  { id: 'motorbike', label: 'Motorbike', icon: Navigation },
  { id: 'car', label: 'Car / Taxi', icon: Car },
  { id: 'bus', label: 'Bus', icon: Bus },
  { id: 'speedboat', label: 'Speedboat', icon: Ship },
];

const TRAFFIC_OPTIONS = [
  { id: 'light', label: 'Light Traffic' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'peak', label: 'Peak / Sunset' },
];

const FACILITY_CATEGORIES = [
  'all',
  'Beach',
  'Hotel',
  'Restaurant',
  'Tourist Attraction',
  'Hospital & Medical',
  'Transport Hub',
  'Emergency & Safety',
  'Facility & ATM',
];

export default function TravelCalculatorPanel() {
  const [points, setPoints] = useState([]);
  const [loadingPoints, setLoadingPoints] = useState(true);

  // Point-to-point state
  const [originId, setOriginId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [gpsOrigin, setGpsOrigin] = useState(null); // { name, latitude, longitude }
  const [travelMode, setTravelMode] = useState('cng');
  const [trafficCondition, setTrafficCondition] = useState('moderate');
  const [routeNotes, setRouteNotes] = useState('');

  const [calculation, setCalculation] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [savingRoute, setSavingRoute] = useState(false);

  // Nearby facilities explorer
  const [nearbyAnchorId, setNearbyAnchorId] = useState('');
  const [nearbyCategory, setNearbyCategory] = useState('all');
  const [nearbyList, setNearbyList] = useState([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  // Multi-stop planner
  const [multiStops, setMultiStops] = useState([]);
  const [multiResult, setMultiResult] = useState(null);
  const [calculatingMulti, setCalculatingMulti] = useState(false);

  // Saved routes (MongoDB)
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Add custom facility modal
  const [showAddPoint, setShowAddPoint] = useState(false);
  const [newPoint, setNewPoint] = useState({
    name: '',
    category: 'Facility & ATM',
    address: '',
    latitude: '21.4272',
    longitude: '92.0058',
    notes: '',
  });
  const [addingPoint, setAddingPoint] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadPointsAndHistory = useCallback(async () => {
    try {
      setLoadingPoints(true);
      const [ptsRes, histRes] = await Promise.all([
        fetchTravelPoints(),
        fetchSavedRoutes().catch(() => ({ data: [] })),
      ]);

      const loadedPoints = ptsRes?.data || [];
      setPoints(loadedPoints);
      setSavedRoutes(histRes?.data || []);

      if (loadedPoints.length >= 2) {
        const laboni = loadedPoints.find((p) => p.name.toLowerCase().includes('laboni')) || loadedPoints[0];
        const inani = loadedPoints.find((p) => p.name.toLowerCase().includes('inani')) || loadedPoints[1];
        const himchari = loadedPoints.find((p) => p.name.toLowerCase().includes('himchari')) || loadedPoints[1];

        setOriginId((prev) => prev || laboni.pointId);
        setDestinationId((prev) => prev || inani.pointId);
        setNearbyAnchorId((prev) => prev || laboni.pointId);
        setMultiStops((prev) => (prev.length >= 2 ? prev : [laboni.pointId, himchari.pointId, inani.pointId]));
      }
    } catch (err) {
      setError(err.message || 'Unable to load beach points and tourist facilities.');
    } finally {
      setLoadingPoints(false);
    }
  }, []);

  useEffect(() => {
    loadPointsAndHistory();
  }, [loadPointsAndHistory]);

  const groupedPoints = useMemo(() => {
    const groups = {};
    for (const pt of points) {
      const cat = pt.category || 'Other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(pt);
    }
    return groups;
  }, [points]);

  const runCalculation = useCallback(
    async (oId = originId, dId = destinationId, mode = travelMode, traffic = trafficCondition, customOrigin = gpsOrigin) => {
      if ((!oId && !customOrigin) || !dId) return;
      setCalculating(true);
      setError('');
      try {
        const res = await calculateTravelDistance({
          ...(customOrigin ? { originCoords: customOrigin } : { originId: oId }),
          destinationId: dId,
          travelMode: mode,
          trafficCondition: traffic,
        });
        setCalculation(res?.data || null);
      } catch (err) {
        setError(err.message || 'Could not calculate route distance & journey time.');
      } finally {
        setCalculating(false);
      }
    },
    [originId, destinationId, travelMode, trafficCondition, gpsOrigin]
  );

  // Auto-calculate once initial points are selected
  useEffect(() => {
    if ((originId || gpsOrigin) && destinationId) {
      runCalculation(originId, destinationId, travelMode, trafficCondition, gpsOrigin);
    }
  }, [originId, destinationId, travelMode, trafficCondition, gpsOrigin, runCalculation]);

  // Load nearby facilities whenever anchor or category changes
  useEffect(() => {
    if (!nearbyAnchorId) return;
    let active = true;
    (async () => {
      try {
        setLoadingNearby(true);
        const res = await fetchNearbyFacilities(nearbyAnchorId, { category: nearbyCategory, maxDistanceKm: 40 });
        if (active) setNearbyList(res?.data || []);
      } catch {
        if (active) setNearbyList([]);
      } finally {
        if (active) setLoadingNearby(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [nearbyAnchorId, nearbyCategory]);

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      setError('Browser geolocation is unavailable. Please select a beach point from the list.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsOrigin({
          name: 'My Current GPS Location',
          category: 'GPS Pin',
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        setOriginId('');
        setNotice('GPS coordinates applied as starting point.');
        setTimeout(() => setNotice(''), 3000);
      },
      () => {
        setError('Unable to access GPS permission. Select an origin from the dropdown.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSwapPoints = () => {
    if (gpsOrigin) {
      setError('Cannot swap when using a live GPS pin as origin. Choose a named origin first.');
      return;
    }
    const prevOrigin = originId;
    setOriginId(destinationId);
    setDestinationId(prevOrigin);
  };

  const handleSaveRoute = async () => {
    if (!calculation) return;
    setSavingRoute(true);
    setError('');
    try {
      const res = await saveRouteToHistory({
        ...(gpsOrigin ? { originCoords: gpsOrigin } : { originId }),
        destinationId,
        travelMode,
        trafficCondition,
        notes: routeNotes.trim(),
      });
      if (res?.data) {
        setSavedRoutes((prev) => [res.data, ...prev]);
        setRouteNotes('');
        setNotice('Route calculation saved to MongoDB!');
        setTimeout(() => setNotice(''), 3000);
      }
    } catch (err) {
      setError(err.message || 'Could not save route to history.');
    } finally {
      setSavingRoute(false);
    }
  };

  const handleToggleFavorite = async (id) => {
    try {
      const res = await toggleSavedRouteFavorite(id);
      if (res?.data) {
        setSavedRoutes((prev) => prev.map((r) => (r._id === id ? res.data : r)));
      }
    } catch (err) {
      setError(err.message || 'Failed to update favorite status.');
    }
  };

  const handleDeleteSavedRoute = async (id) => {
    try {
      await deleteSavedRoute(id);
      setSavedRoutes((prev) => prev.filter((r) => r._id !== id));
      setNotice('Saved route deleted.');
      setTimeout(() => setNotice(''), 2500);
    } catch (err) {
      setError(err.message || 'Could not delete saved route.');
    }
  };

  const handleLoadSavedRoute = (route) => {
    if (route.origin?.pointId && route.origin.pointId !== 'custom_gps') {
      setGpsOrigin(null);
      setOriginId(route.origin.pointId);
    } else if (route.origin) {
      setGpsOrigin(route.origin);
      setOriginId('');
    }
    if (route.destination?.pointId) {
      setDestinationId(route.destination.pointId);
    }
    setTravelMode(route.travelMode || 'cng');
    setTrafficCondition(route.trafficCondition || 'moderate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCalculateMultiStop = async () => {
    const validStops = multiStops.filter(Boolean);
    if (validStops.length < 2) {
      setError('Select at least 2 stops for the multi-stop trip planner.');
      return;
    }
    setCalculatingMulti(true);
    setError('');
    try {
      const res = await calculateMultiStopTrip({
        stops: validStops,
        travelMode,
        trafficCondition,
      });
      setMultiResult(res?.data || null);
    } catch (err) {
      setError(err.message || 'Could not calculate multi-stop itinerary.');
    } finally {
      setCalculatingMulti(false);
    }
  };

  const handleCreateCustomPoint = async (e) => {
    e.preventDefault();
    setAddingPoint(true);
    setError('');
    try {
      const res = await createTravelPoint({
        name: newPoint.name,
        category: newPoint.category,
        address: newPoint.address,
        latitude: Number(newPoint.latitude),
        longitude: Number(newPoint.longitude),
        notes: newPoint.notes,
      });
      if (res?.data) {
        setPoints((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
        setDestinationId(res.data.pointId);
        setShowAddPoint(false);
        setNewPoint({
          name: '',
          category: 'Facility & ATM',
          address: '',
          latitude: '21.4272',
          longitude: '92.0058',
          notes: '',
        });
        setNotice(`Added "${res.data.name}" to MongoDB & selected it as destination.`);
        setTimeout(() => setNotice(''), 3500);
      }
    } catch (err) {
      setError(err.message || 'Could not add custom point.');
    } finally {
      setAddingPoint(false);
    }
  };

  const cardStyle = {
    background: 'rgba(17, 28, 45, 0.9)',
    border: '1px solid rgba(56, 189, 248, 0.16)',
    borderRadius: '18px',
    padding: '1.5rem',
    boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
  };

  const inputStyle = {
    width: '100%',
    padding: '0.68rem 0.9rem',
    borderRadius: '10px',
    border: '1px solid rgba(255,255,255,0.14)',
    background: '#0b1320',
    color: '#f8fafc',
    fontSize: '0.9rem',
    outline: 'none',
  };

  const displayedHistory = favoritesOnly ? savedRoutes.filter((r) => r.isFavorite) : savedRoutes;

  if (loadingPoints) {
    return <Loader message="Loading beach points & tourist facilities from MongoDB..." />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <Alert type="danger" message={error} onClose={() => setError('')} />
      <Alert type="success" message={notice} onClose={() => setNotice('')} />

      {/* ─── TOP CALCULATOR + RESULT GRID ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left: Route Inputs */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem' }}>
            <div>
              <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Point-to-Point Planner
              </span>
              <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.25rem', color: '#fff' }}>
                Distance &amp; Journey Time Calculator
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button variant="secondary" size="sm" icon={Navigation} onClick={handleUseMyGps}>
                Use GPS
              </Button>
              <Button variant="outline" size="sm" icon={Plus} onClick={() => setShowAddPoint(true)}>
                Add Point
              </Button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {/* Origin */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: '600', color: '#cbd5e1' }}>
                  Starting Point (Beach / Hotel / Hub)
                </label>
                {gpsOrigin && (
                  <button
                    type="button"
                    onClick={() => {
                      setGpsOrigin(null);
                      if (points[0]) setOriginId(points[0].pointId);
                    }}
                    style={{ background: 'none', border: 'none', color: '#38bdf8', fontSize: '0.76rem', cursor: 'pointer', fontWeight: '600' }}
                  >
                    Switch to List
                  </button>
                )}
              </div>

              {gpsOrigin ? (
                <div
                  style={{
                    ...inputStyle,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderColor: 'rgba(16,185,129,0.5)',
                  }}
                >
                  <span style={{ color: '#34d399', fontWeight: '600' }}>
                    {gpsOrigin.name} ({gpsOrigin.latitude}, {gpsOrigin.longitude})
                  </span>
                </div>
              ) : (
                <select
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    setNearbyAnchorId(e.target.value);
                  }}
                  style={inputStyle}
                >
                  {Object.entries(groupedPoints).map(([category, items]) => (
                    <optgroup key={category} label={category}>
                      {items.map((pt) => (
                        <option key={pt.pointId} value={pt.pointId}>
                          {pt.name} ({pt.category})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              )}
            </div>

            {/* Swap Button */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={handleSwapPoints}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.38rem 0.9rem',
                  borderRadius: '999px',
                  border: '1px solid rgba(56,189,248,0.35)',
                  background: 'rgba(56,189,248,0.12)',
                  color: '#38bdf8',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <ArrowRightLeft size={13} />
                Swap Origin &amp; Destination
              </button>
            </div>

            {/* Destination */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '0.35rem' }}>
                Destination (Beach Point / Tourist Facility)
              </label>
              <select value={destinationId} onChange={(e) => setDestinationId(e.target.value)} style={inputStyle}>
                {Object.entries(groupedPoints).map(([category, items]) => (
                  <optgroup key={category} label={category}>
                    {items.map((pt) => (
                      <option key={pt.pointId} value={pt.pointId}>
                        {pt.name} ({pt.category})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Travel Mode Pills */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '0.45rem' }}>
                Travel Mode
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))', gap: '0.45rem' }}>
                {MODE_OPTIONS.map((m) => {
                  const Icon = m.icon;
                  const active = travelMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTravelMode(m.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                        padding: '0.52rem 0.6rem',
                        borderRadius: '10px',
                        border: active ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                        background: active ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.03)',
                        color: active ? '#34d399' : '#cbd5e1',
                        fontSize: '0.8rem',
                        fontWeight: active ? '700' : '500',
                        cursor: 'pointer',
                      }}
                    >
                      <Icon size={14} />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Traffic Condition */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '0.4rem' }}>
                Road &amp; Crowd Condition
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem' }}>
                {TRAFFIC_OPTIONS.map((t) => {
                  const active = trafficCondition === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTrafficCondition(t.id)}
                      style={{
                        padding: '0.48rem 0.5rem',
                        borderRadius: '10px',
                        border: active ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                        background: active ? 'rgba(56,189,248,0.16)' : 'rgba(255,255,255,0.03)',
                        color: active ? '#38bdf8' : '#94a3b8',
                        fontSize: '0.78rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Save Note & Actions */}
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
              <input
                type="text"
                value={routeNotes}
                onChange={(e) => setRouteNotes(e.target.value)}
                placeholder="Optional note (e.g., Sunset trip plan)"
                style={{ ...inputStyle, flex: '1 1 180px' }}
              />
              <Button
                variant="primary"
                icon={Bookmark}
                loading={savingRoute}
                disabled={!calculation}
                onClick={handleSaveRoute}
              >
                Save Route
              </Button>
            </div>
          </div>
        </div>

        {/* Right: Route Calculation Result */}
        <div style={cardStyle}>
          {calculating && !calculation ? (
            <Loader message="Calculating coastal distance and journey times..." />
          ) : calculation ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                    Estimated Journey Summary
                  </span>
                  <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.2rem', color: '#fff' }}>
                    {calculation.origin.name} → {calculation.destination.name}
                  </h2>
                </div>
                <a
                  href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${calculation.origin.latitude}%2C${calculation.origin.longitude}%3B${calculation.destination.latitude}%2C${calculation.destination.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(56,189,248,0.35)',
                    color: '#38bdf8',
                    fontSize: '0.78rem',
                    fontWeight: '600',
                    textDecoration: 'none',
                  }}
                >
                  <ExternalLink size={13} /> Open Map Route
                </a>
              </div>

              {/* 4 Key Metric Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.75rem' }}>
                <div style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '14px', padding: '0.9rem' }}>
                  <div style={{ fontSize: '0.74rem', color: '#6ee7b7', fontWeight: '700', textTransform: 'uppercase' }}>
                    Route Distance
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#fff', marginTop: '0.2rem' }}>
                    {calculation.estimatedRoadDistanceKm} km
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {calculation.estimatedRoadDistanceMeters?.toLocaleString()} meters
                  </div>
                </div>

                <div style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.3)', borderRadius: '14px', padding: '0.9rem' }}>
                  <div style={{ fontSize: '0.74rem', color: '#7dd3fc', fontWeight: '700', textTransform: 'uppercase' }}>
                    Journey Time
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#fff', marginTop: '0.2rem' }}>
                    {calculation.estimatedDurationFormatted}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    via {calculation.travelModeLabel}
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '0.9rem' }}>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
                    Direct / Air Dist
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: '#fff', marginTop: '0.2rem' }}>
                    {calculation.straightLineDistanceKm} km
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {calculation.straightLineDistanceMiles} miles
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '0.9rem' }}>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
                    Direction
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: '#fff', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Compass size={18} color="#f59e0b" />
                    {calculation.compassDirection}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {calculation.bearingDegrees}° bearing
                  </div>
                </div>
              </div>

              {/* Coastal Travel Advisories */}
              {calculation.advisories?.length > 0 && (
                <div
                  style={{
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    borderRadius: '12px',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#fbbf24', fontSize: '0.78rem', fontWeight: '700', marginBottom: '0.3rem' }}>
                    <Sparkles size={14} />
                    Coastal Route Notes
                  </div>
                  {calculation.advisories.map((adv, idx) => (
                    <p key={idx} style={{ margin: '0.15rem 0', fontSize: '0.82rem', color: '#fde68a' }}>
                      • {adv}
                    </p>
                  ))}
                </div>
              )}

              {/* All Modes Comparison */}
              <div>
                <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.96rem', color: '#e2e8f0' }}>
                  Compare All Transport Modes
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.6rem' }}>
                  {(calculation.modeComparisons || []).map((item) => {
                    const isSelected = item.mode === calculation.travelMode;
                    return (
                      <button
                        key={item.mode}
                        type="button"
                        onClick={() => setTravelMode(item.mode)}
                        style={{
                          textAlign: 'left',
                          padding: '0.75rem',
                          borderRadius: '12px',
                          border: isSelected
                            ? '1px solid #38bdf8'
                            : item.recommended
                              ? '1px solid rgba(16,185,129,0.45)'
                              : '1px solid rgba(255,255,255,0.08)',
                          background: isSelected ? 'rgba(56,189,248,0.14)' : 'rgba(11, 19, 32, 0.8)',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.3rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#fff' }}>{item.label}</span>
                          {item.recommended && (
                            <span style={{ fontSize: '0.65rem', fontWeight: '800', color: '#34d399', textTransform: 'uppercase' }}>
                              Best
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#38bdf8', marginTop: '0.25rem' }}>
                          {item.durationFormatted}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          {item.distanceKm} km • ~{item.avgSpeedKmh} km/h
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <p style={{ color: '#94a3b8' }}>Select origin and destination points to compute travel distance and journey time.</p>
          )}
        </div>
      </div>

      {/* ─── NEARBY TOURIST FACILITIES EXPLORER ─── */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Proximity Explorer
            </span>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.22rem', color: '#fff' }}>
              Nearby Tourist Facilities from Selected Point
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={nearbyAnchorId}
              onChange={(e) => setNearbyAnchorId(e.target.value)}
              style={{ ...inputStyle, width: 'auto', minWidth: '220px' }}
            >
              {points.map((pt) => (
                <option key={pt.pointId} value={pt.pointId}>
                  Near: {pt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {FACILITY_CATEGORIES.map((cat) => {
            const active = nearbyCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setNearbyCategory(cat)}
                style={{
                  padding: '0.38rem 0.8rem',
                  borderRadius: '999px',
                  border: active ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                  background: active ? 'rgba(56,189,248,0.16)' : 'rgba(255,255,255,0.03)',
                  color: active ? '#38bdf8' : '#94a3b8',
                  fontSize: '0.78rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                {cat === 'all' ? 'All Facilities' : cat}
              </button>
            );
          })}
        </div>

        {loadingNearby ? (
          <Loader message="Finding nearby tourist facilities..." />
        ) : nearbyList.length === 0 ? (
          <p style={{ color: '#94a3b8', margin: 0 }}>No nearby facilities matched this category filter.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.9rem' }}>
            {nearbyList.map((fac) => (
              <div
                key={fac.pointId}
                style={{
                  background: 'rgba(11, 19, 32, 0.82)',
                  border: '1px solid rgba(255,255,255,0.09)',
                  borderRadius: '14px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: '700' }}>{fac.category}</span>
                    <h4 style={{ margin: '0.15rem 0 0', fontSize: '0.96rem', color: '#fff' }}>{fac.name}</h4>
                  </div>
                  <span style={{ fontSize: '0.76rem', fontWeight: '700', color: '#34d399', whiteSpace: 'nowrap' }}>
                    {fac.estimatedRoadDistanceKm} km
                  </span>
                </div>

                <div style={{ fontSize: '0.8rem', color: '#cbd5e1', display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                  <span>
                    <Footprints size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    Walk: {fac.walkingTimeFormatted}
                  </span>
                  <span>
                    <Clock size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    CNG: {fac.cngTimeFormatted}
                  </span>
                </div>

                {fac.notes && (
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.45, flex: 1 }}>
                    {fac.notes}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setGpsOrigin(null);
                    setOriginId(nearbyAnchorId);
                    setDestinationId(fac.pointId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={{
                    marginTop: '0.3rem',
                    padding: '0.42rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(16,185,129,0.35)',
                    background: 'rgba(16,185,129,0.12)',
                    color: '#34d399',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Calculate Route Here
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── MULTI-STOP ITINERARY + SAVED ROUTES HISTORY ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Multi-Stop Planner */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Day Trip Planner
              </span>
              <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.15rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ListChecks size={18} color="#f59e0b" />
                Multi-Stop Journey Calculator
              </h3>
            </div>
            {multiStops.length < 8 && (
              <Button
                variant="secondary"
                size="sm"
                icon={Plus}
                onClick={() => setMultiStops((prev) => [...prev, points[0]?.pointId || ''])}
              >
                Add Stop
              </Button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
            {multiStops.map((stopId, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: 'rgba(56,189,248,0.18)',
                    color: '#38bdf8',
                    fontSize: '0.75rem',
                    fontWeight: '800',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>
                <select
                  value={stopId}
                  onChange={(e) => {
                    const next = [...multiStops];
                    next[idx] = e.target.value;
                    setMultiStops(next);
                  }}
                  style={inputStyle}
                >
                  {points.map((pt) => (
                    <option key={pt.pointId} value={pt.pointId}>
                      {pt.name} ({pt.category})
                    </option>
                  ))}
                </select>
                {multiStops.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setMultiStops((prev) => prev.filter((_, i) => i !== idx))}
                    style={{
                      background: 'rgba(239,68,68,0.14)',
                      border: '1px solid rgba(239,68,68,0.3)',
                      color: '#f87171',
                      borderRadius: '8px',
                      padding: '0.45rem',
                      cursor: 'pointer',
                    }}
                    aria-label="Remove stop"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <Button variant="primary" icon={Route} loading={calculatingMulti} onClick={handleCalculateMultiStop}>
            Calculate Full Multi-Stop Trip
          </Button>

          {multiResult && (
            <div
              style={{
                marginTop: '1.1rem',
                padding: '1rem',
                borderRadius: '14px',
                background: 'rgba(11, 19, 32, 0.85)',
                border: '1px solid rgba(245,158,11,0.35)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.7rem' }}>
                <strong style={{ color: '#fbbf24', fontSize: '0.95rem' }}>
                  Total: {multiResult.totalDistanceKm} km • {multiResult.totalDurationFormatted}
                </strong>
                <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  {multiResult.stopCount} stops ({multiResult.travelMode})
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {multiResult.legs.map((leg) => (
                  <div
                    key={leg.legNumber}
                    style={{
                      fontSize: '0.82rem',
                      color: '#cbd5e1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                      paddingBottom: '0.35rem',
                    }}
                  >
                    <span>
                      <strong>Leg {leg.legNumber}:</strong> {leg.from.name} → {leg.to.name}
                    </span>
                    <span style={{ color: '#38bdf8', fontWeight: '700', whiteSpace: 'nowrap' }}>
                      {leg.estimatedDistanceKm} km • {leg.durationFormatted}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Saved Routes History (MongoDB) */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                MongoDB Travel History
              </span>
              <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.15rem', color: '#fff' }}>
                Saved Routes ({displayedHistory.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '999px',
                border: favoritesOnly ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.12)',
                background: favoritesOnly ? 'rgba(245,158,11,0.18)' : 'rgba(255,255,255,0.04)',
                color: favoritesOnly ? '#fbbf24' : '#cbd5e1',
                fontSize: '0.78rem',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              <Star size={13} />
              Favorites Only
            </button>
          </div>

          {displayedHistory.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', margin: 0 }}>
              No saved routes yet. Calculate any route and click &ldquo;Save Route&rdquo; to store it in MongoDB.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto' }}>
              {displayedHistory.map((r) => (
                <div
                  key={r._id}
                  style={{
                    background: 'rgba(11, 19, 32, 0.82)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    borderRadius: '12px',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <strong style={{ color: '#fff', fontSize: '0.9rem' }}>
                      {r.origin?.name} → {r.destination?.name}
                    </strong>
                    <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(r._id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: r.isFavorite ? '#fbbf24' : '#64748b',
                          cursor: 'pointer',
                          padding: '2px',
                        }}
                        aria-label="Toggle favorite"
                      >
                        <Star size={15} fill={r.isFavorite ? '#fbbf24' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedRoute(r._id)}
                        style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', padding: '2px' }}
                        aria-label="Delete saved route"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: '#38bdf8', fontWeight: '700' }}>
                    {r.estimatedRoadDistanceKm} km • {r.estimatedDurationFormatted} ({r.travelMode}, {r.trafficCondition} traffic)
                  </div>

                  {r.notes && <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{r.notes}</div>}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem' }}>
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {new Date(r.createdAt).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLoadSavedRoute(r)}
                      style={{
                        background: 'rgba(56,189,248,0.14)',
                        border: '1px solid rgba(56,189,248,0.35)',
                        color: '#38bdf8',
                        borderRadius: '6px',
                        padding: '0.24rem 0.6rem',
                        fontSize: '0.74rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      Load Route
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Custom Point Modal */}
      {showAddPoint && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 10, 20, 0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 500,
          }}
        >
          <div style={{ ...cardStyle, width: '100%', maxWidth: '480px', background: '#0f1b2e' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#fff' }}>Add Custom Beach Point / Facility</h3>
              <button
                type="button"
                onClick={() => setShowAddPoint(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCustomPoint} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <input
                type="text"
                required
                placeholder="Facility or Beach Point Name"
                value={newPoint.name}
                onChange={(e) => setNewPoint((p) => ({ ...p, name: e.target.value }))}
                style={inputStyle}
              />
              <select
                value={newPoint.category}
                onChange={(e) => setNewPoint((p) => ({ ...p, category: e.target.value }))}
                style={inputStyle}
              >
                {FACILITY_CATEGORIES.filter((c) => c !== 'all').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Address / Coastal Area"
                value={newPoint.address}
                onChange={(e) => setNewPoint((p) => ({ ...p, address: e.target.value }))}
                style={inputStyle}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Latitude"
                  value={newPoint.latitude}
                  onChange={(e) => setNewPoint((p) => ({ ...p, latitude: e.target.value }))}
                  style={inputStyle}
                />
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Longitude"
                  value={newPoint.longitude}
                  onChange={(e) => setNewPoint((p) => ({ ...p, longitude: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <input
                type="text"
                placeholder="Notes (optional)"
                value={newPoint.notes}
                onChange={(e) => setNewPoint((p) => ({ ...p, notes: e.target.value }))}
                style={inputStyle}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <Button variant="ghost" onClick={() => setShowAddPoint(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={addingPoint} icon={MapPin}>
                  Save Facility Point
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
