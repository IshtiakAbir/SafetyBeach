import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Compass, Search, X, Umbrella, Building2, Utensils, Landmark } from 'lucide-react';
import { fetchFavourites } from '../services/favouritesApi.js';
import { useFavourites } from '../hooks/FavouritesContext.jsx';
import LocationCard from '../components/LocationCard.jsx';
import { LocationSkeletonGrid } from '../components/LocationSkeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';

// ─── Category Config ──────────────────────────────────────────────────────────
const CATEGORIES = [
  { label: 'All', value: '', icon: null },
  { label: 'Beaches', value: 'Beach', icon: Umbrella, color: '#0284c7' },
  { label: 'Hotels', value: 'Hotel', icon: Building2, color: '#10b981' },
  { label: 'Restaurants', value: 'Restaurant', icon: Utensils, color: '#f59e0b' },
  { label: 'Attractions', value: 'Tourist Attraction', icon: Landmark, color: '#8b5cf6' },
];

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 140px' }}>
    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={22} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#fff', lineHeight: 1, fontFamily: 'var(--font-heading, Outfit, sans-serif)' }}>{value}</div>
      <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)', fontWeight: '600', marginTop: '0.2rem' }}>{label}</div>
    </div>
  </div>
);

// ─── Component ────────────────────────────────────────────────────────────────
const MyFavourites = () => {
  const { initSavedIds, savedIds } = useFavourites();

  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const loadFavourites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFavourites();
      // API returns { success: true, data: [...], total, categoryCounts }
      const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
      setFavourites(list);
      // Sync context with current saved IDs
      initSavedIds(list.map((f) => f.location?._id || f.location).filter(Boolean));
    } catch (err) {
      setError(err.message || 'Failed to load your saved places.');
    } finally {
      setLoading(false);
    }
  }, [initSavedIds]);

  useEffect(() => { loadFavourites(); }, [loadFavourites]);

  // Keep list & counts in sync if user removes a favourite directly from this page
  const activeFavourites = useMemo(() => {
    return favourites.filter((fav) => fav.location && savedIds.has(String(fav.location._id)));
  }, [favourites, savedIds]);

  const categoryCounts = useMemo(() => {
    const counts = { Beach: 0, Hotel: 0, Restaurant: 0, 'Tourist Attraction': 0 };
    activeFavourites.forEach((fav) => {
      const cat = fav.location?.category;
      if (cat && counts[cat] !== undefined) counts[cat]++;
    });
    return counts;
  }, [activeFavourites]);

  // Client-side filter: category + search
  const filteredFavourites = useMemo(() => {
    return activeFavourites.filter((fav) => {
      const loc = fav.location;
      if (!loc) return false;
      const matchCat = !activeCategory || loc.category === activeCategory;
      const matchSearch = !searchQuery
        || loc.name?.toLowerCase().includes(searchQuery.toLowerCase())
        || loc.shortDescription?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeFavourites, activeCategory, searchQuery]);

  const totalSaved = activeFavourites.length;

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg-dark, #0a1420)', fontFamily: 'var(--font-body, "Plus Jakarta Sans", sans-serif)' }}>

      {/* ── Page Header ───────────────────────────────────────────────────── */}
      <div style={{ background: 'linear-gradient(135deg, #0d1f30 0%, #0a1420 100%)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '3rem 1.5rem 2.5rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

          {/* Back link */}
          <Link
            to="/dashboard/feature1"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#38bdf8', textDecoration: 'none', fontWeight: '600', marginBottom: '1.5rem', opacity: 0.8 }}
          >
            ← Discover Places
          </Link>

          {/* Title */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
            <div>
              <h1 style={{ margin: '0 0 0.5rem', fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: '800', color: '#fff', fontFamily: 'var(--font-heading, Outfit, sans-serif)', lineHeight: 1.1 }}>
                Your Saved Escapes
              </h1>
              <p style={{ margin: 0, fontSize: '1rem', color: 'rgba(255,255,255,0.5)', maxWidth: '480px' }}>
                All the places you love, together in one beautiful collection.
              </p>
            </div>
            <div style={{ width: '56px', height: '56px', borderRadius: '18px', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Heart size={26} color="#f87171" fill="#f87171" />
            </div>
          </div>

          {/* Stats row */}
          {!loading && totalSaved > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <StatCard icon={Heart} label="Total Saved" value={totalSaved} color="#f87171" />
              {categoryCounts['Beach'] > 0 && <StatCard icon={Umbrella} label="Beaches" value={categoryCounts['Beach']} color="#0284c7" />}
              {categoryCounts['Hotel'] > 0 && <StatCard icon={Building2} label="Hotels" value={categoryCounts['Hotel']} color="#10b981" />}
              {categoryCounts['Restaurant'] > 0 && <StatCard icon={Utensils} label="Restaurants" value={categoryCounts['Restaurant']} color="#f59e0b" />}
              {categoryCounts['Tourist Attraction'] > 0 && <StatCard icon={Landmark} label="Attractions" value={categoryCounts['Tourist Attraction']} color="#8b5cf6" />}
            </div>
          )}
        </div>
      </div>

      {/* ── Filters ─────────────────────────────────────────────────────── */}
      {!loading && totalSaved > 0 && (
        <div style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '1rem 1.5rem' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>

            {/* Category pills */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', flex: 1 }}>
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    onClick={() => setActiveCategory(cat.value)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.4rem',
                      padding: '0.5rem 1rem',
                      borderRadius: '50px',
                      border: isActive ? 'none' : '1px solid rgba(255,255,255,0.1)',
                      background: isActive
                        ? (cat.color ? `${cat.color}cc` : 'linear-gradient(135deg,#0ea5e9,#0284c7)')
                        : 'rgba(255,255,255,0.04)',
                      color: isActive ? '#fff' : 'rgba(255,255,255,0.6)',
                      fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s',
                    }}
                  >
                    {cat.icon && <cat.icon size={13} />}
                    {cat.label}
                    {cat.value && categoryCounts[cat.value] > 0 && (
                      <span style={{ marginLeft: '0.2rem', background: 'rgba(0,0,0,0.25)', borderRadius: '50px', padding: '0 0.4rem', fontSize: '0.72rem' }}>
                        {categoryCounts[cat.value]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search input */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <Search size={15} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.35)', pointerEvents: 'none' }} />
              <input
                type="text"
                placeholder="Search saved places…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.4rem', paddingRight: searchQuery ? '2.4rem' : '1rem', paddingTop: '0.55rem', paddingBottom: '0.55rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '50px', color: '#fff', fontSize: '0.85rem', outline: 'none', width: '220px' }}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 0, display: 'flex' }}>
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Content ──────────────────────────────────────────────────────── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>

        {loading && <LocationSkeletonGrid count={6} />}

        {error && (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'rgba(255,255,255,0.5)' }}>
            <p>{error}</p>
            <button onClick={loadFavourites} style={{ marginTop: '1rem', padding: '0.65rem 1.5rem', background: 'rgba(56,189,248,0.15)', border: '1px solid #38bdf8', borderRadius: '10px', color: '#38bdf8', fontWeight: '700', cursor: 'pointer' }}>
              Retry
            </button>
          </div>
        )}

        {/* Empty: no favourites at all */}
        {!loading && !error && totalSaved === 0 && (
          <EmptyState mode="favourites" />
        )}

        {/* Empty: filtered result */}
        {!loading && !error && totalSaved > 0 && filteredFavourites.length === 0 && (
          <EmptyState
            mode="search"
            searchQuery={searchQuery || activeCategory}
            onReset={() => { setActiveCategory(''); setSearchQuery(''); }}
          />
        )}

        {/* Grid */}
        {!loading && !error && filteredFavourites.length > 0 && (
          <>
            <p style={{ margin: '0 0 1.5rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.35)', fontWeight: '600' }}>
              {filteredFavourites.length} place{filteredFavourites.length !== 1 ? 's' : ''} saved
              {(activeCategory || searchQuery) ? ' (filtered)' : ''}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
              {filteredFavourites.map((fav) => (
                <LocationCard
                  key={fav.favouriteId || fav.location?._id}
                  location={fav.location}
                />
              ))}
            </div>
          </>
        )}

        {/* Explore CTA */}
        {!loading && !error && (
          <div style={{ marginTop: '4rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2.5rem 3rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px' }}>
              <Compass size={32} color="#38bdf8" />
              <div>
                <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.1rem', fontWeight: '700', color: '#fff', fontFamily: 'var(--font-heading, Outfit, sans-serif)' }}>Discover More Places</h3>
                <p style={{ margin: '0 0 1.25rem', fontSize: '0.88rem', color: 'rgba(255,255,255,0.45)' }}>
                  Explore beaches, hotels, restaurants, and attractions around Cox's Bazar.
                </p>
              </div>
              <Link
                to="/dashboard/feature1"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 2rem', background: 'linear-gradient(135deg,#0ea5e9,#0284c7)', borderRadius: '12px', color: '#fff', textDecoration: 'none', fontWeight: '700', fontSize: '0.9rem', boxShadow: '0 4px 20px rgba(14,165,233,0.3)' }}
              >
                <Compass size={16} />
                Explore Places
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyFavourites;
