import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, SlidersHorizontal, Heart, MapPin, ArrowRight } from 'lucide-react';
import { fetchLocations } from '../services/favouritesApi.js';
import { fetchFavourites } from '../services/favouritesApi.js';
import { useFavourites } from '../hooks/FavouritesContext.jsx';
import LocationCard from '../components/LocationCard.jsx';
import { LocationSkeletonGrid } from '../components/LocationSkeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';

const CATEGORIES = [
  { label: 'All Places', value: '' },
  { label: '🏖️ Beaches', value: 'Beach' },
  { label: '🏨 Hotels', value: 'Hotel' },
  { label: '🍽️ Restaurants', value: 'Restaurant' },
  { label: '🗺️ Attractions', value: 'Tourist Attraction' },
];

const SORTS = [
  { label: 'Recently Added', value: 'newest' },
  { label: 'Name A–Z', value: 'name_asc' },
];

const DiscoverPlaces = () => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [imgBgError, setImgBgError] = useState(false);
  const { initSavedIds, savedIds } = useFavourites();
  const debounceRef = useRef(null);

  // Debounce search input
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  // Load locations and favourite IDs on mount & filter changes
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [locsRes, favsRes] = await Promise.all([
          fetchLocations({ category: category || undefined, search: debouncedSearch || undefined, sort }),
          fetchFavourites(),
        ]);
        setLocations(locsRes.data || []);
        setTotal(locsRes.pagination?.total || 0);
        // Seed the favourites context with saved IDs
        const savedLocationIds = (favsRes.data || []).map((f) => f.location?._id).filter(Boolean);
        initSavedIds(savedLocationIds);
      } catch (err) {
        setError('Failed to load locations. Please check your connection and try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [category, debouncedSearch, sort]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleReset = () => {
    setSearch('');
    setCategory('');
    setSort('newest');
  };

  const hasFilters = category || search;

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg-dark)' }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            background: 'rgba(16, 185, 129, 0.95)',
            color: '#fff',
            padding: '0.75rem 1.5rem',
            borderRadius: '12px',
            fontWeight: '600',
            fontSize: '0.9rem',
            zIndex: 1000,
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          }}
        >
          {toast}
        </div>
      )}

      {/* ── Hero Section ── */}
      <div style={{ position: 'relative', minHeight: '420px', display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
        {!imgBgError ? (
          <img
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&q=85"
            alt="Coastal destination"
            loading="eager"
            onError={() => setImgBgError(true)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 40%' }}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #0f2b48, #0284c7)' }} />
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,20,32,0.3) 0%, rgba(10,20,32,0.92) 100%)' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '80px', background: 'linear-gradient(to bottom, transparent, var(--bg-dark))' }} />

        <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: '1280px', margin: '0 auto', padding: '5rem 2rem 3rem' }}>
          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.82rem', color: 'rgba(255,255,255,0.5)' }}>
            <Link to="/dashboard" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none' }}>Dashboard</Link>
            <span>/</span>
            <span style={{ color: '#38bdf8' }}>Discover & Save Places</span>
          </div>

          <h1 style={{ margin: '0 0 0.75rem', fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontWeight: '800', color: '#fff', fontFamily: 'var(--font-heading)', lineHeight: 1.1, maxWidth: '700px' }}>
            Discover Your Next<br />
            <span style={{ background: 'linear-gradient(to right, #38bdf8, #06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Coastal Escape
            </span>
          </h1>
          <p style={{ margin: '0 0 2.5rem', fontSize: '1.05rem', color: 'rgba(255,255,255,0.65)', maxWidth: '560px', lineHeight: 1.65 }}>
            Explore beautiful beaches, hidden gems, unforgettable stays, and local flavours. Save the places you love and plan your next adventure.
          </p>

          {/* Search bar in hero */}
          <div style={{ display: 'flex', gap: '0.75rem', maxWidth: '600px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', pointerEvents: 'none' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search beaches, hotels, attractions..."
                style={{
                  width: '100%',
                  padding: '0.85rem 2.5rem 0.85rem 2.75rem',
                  background: 'rgba(255,255,255,0.1)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '0.95rem',
                  outline: 'none',
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <Link
              to="/dashboard/feature1/favourites"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.25rem',
                background: 'rgba(239,68,68,0.9)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(239,68,68,0.6)',
                borderRadius: '12px',
                color: '#fff',
                fontWeight: '700',
                fontSize: '0.9rem',
                textDecoration: 'none',
                flexShrink: 0,
              }}
            >
              <Heart size={16} style={{ fill: '#fff' }} />
              My Favourites
              <span
                style={{
                  background: 'rgba(0,0,0,0.28)',
                  padding: '0.1rem 0.5rem',
                  borderRadius: '50px',
                  fontSize: '0.78rem',
                  fontWeight: '800',
                  minWidth: '22px',
                  textAlign: 'center',
                }}
              >
                {savedIds.size}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Filters & Grid ── */}
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem 2rem 5rem' }}>
        {/* Category + Sort Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
          {/* Category Pills */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {CATEGORIES.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  style={{
                    padding: '0.45rem 1rem',
                    borderRadius: '100px',
                    border: active ? '1px solid #0284c7' : '1px solid rgba(255,255,255,0.12)',
                    background: active ? 'rgba(2, 132, 199, 0.2)' : 'rgba(255,255,255,0.04)',
                    color: active ? '#38bdf8' : 'rgba(255,255,255,0.65)',
                    fontWeight: active ? '700' : '600',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Sort + Result Count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {!loading && (
              <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap' }}>
                {total} place{total !== 1 ? 's' : ''}
              </span>
            )}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{
                padding: '0.42rem 0.9rem',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                color: 'rgba(255,255,255,0.7)',
                fontSize: '0.83rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div style={{ padding: '1rem 1.5rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', color: '#f87171', marginBottom: '2rem', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && <LocationSkeletonGrid count={8} />}

        {/* Loaded — empty */}
        {!loading && !error && locations.length === 0 && (
          <EmptyState
            mode={hasFilters ? 'search' : 'discover'}
            onReset={hasFilters ? handleReset : undefined}
          />
        )}

        {/* Loaded — grid */}
        {!loading && !error && locations.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(285px, 1fr))',
              gap: '1.5rem',
            }}
            className="animate-fade-in"
          >
            {locations.map((loc) => (
              <LocationCard
                key={loc._id}
                location={loc}
                onFavouriteError={showToast}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscoverPlaces;
