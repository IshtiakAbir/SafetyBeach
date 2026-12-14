import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Info, Image as ImageIcon, Star, ChevronRight, AlertCircle } from 'lucide-react';
import { fetchLocationById, fetchLocations } from '../services/favouritesApi.js';
import { useFavourites } from '../hooks/FavouritesContext.jsx';
import FavouriteButton from '../components/FavouriteButton.jsx';
import LocationCard from '../components/LocationCard.jsx';
import LocationSkeleton, { LocationSkeletonGrid } from '../components/LocationSkeleton.jsx';

// ─── Category Colours ───────────────────────────────────────────────────────
const CATEGORY_COLOR = {
  Beach: '#0284c7',
  Hotel: '#10b981',
  Restaurant: '#f59e0b',
  'Tourist Attraction': '#8b5cf6',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const categoryColor = (cat) => CATEGORY_COLOR[cat] || '#38bdf8';

const HeroSkeleton = () => (
  <div style={{ width: '100%', height: '480px', background: 'linear-gradient(90deg,#0d1f30 25%,#162d44 50%,#0d1f30 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.6s infinite' }} />
);

const SectionLabel = ({ children }) => (
  <h3 style={{ margin: '0 0 1rem', fontSize: '0.78rem', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
    {children}
  </h3>
);

// ─── Component ───────────────────────────────────────────────────────────────
const LocationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSaved, isPending, toggle } = useFavourites();

  const [location, setLocation] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [imgError, setImgError] = useState(false);

  // Fetch main location
  const loadLocation = useCallback(async () => {
    setLoading(true);
    setError(null);
    setImgError(false);
    try {
      const data = await fetchLocationById(id);
      setLocation(data);
    } catch (err) {
      setError(err.message || 'Location not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Fetch related locations (same category, exclude current)
  const loadRelated = useCallback(async (category) => {
    if (!category) return;
    setRelatedLoading(true);
    try {
      const data = await fetchLocations({ category, limit: 4 });
      const items = (data.locations || data).filter((l) => l._id !== id).slice(0, 3);
      setRelated(items);
    } catch {
      setRelated([]);
    } finally {
      setRelatedLoading(false);
    }
  }, [id]);

  useEffect(() => { loadLocation(); }, [loadLocation]);
  useEffect(() => { if (location) loadRelated(location.category); }, [location, loadRelated]);

  // Keyboard handler for lightbox
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setLightboxSrc(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Error State ─────────────────────────────────────────────────────────
  if (error) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', padding: '3rem 1rem', textAlign: 'center' }}>
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'rgba(239,68,68,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AlertCircle size={34} color="#ef4444" />
        </div>
        <div>
          <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem', fontWeight: '700', color: '#fff', fontFamily: 'var(--font-heading)' }}>Location Not Found</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.5)', fontSize: '0.95rem' }}>{error}</p>
        </div>
        <button
          onClick={() => navigate('/dashboard/feature1')}
          style={{ padding: '0.75rem 1.75rem', background: 'linear-gradient(135deg,#0ea5e9,#0284c7)', border: 'none', borderRadius: '12px', color: '#fff', fontWeight: '700', fontSize: '0.95rem', cursor: 'pointer' }}
        >
          Explore All Places
        </button>
      </div>
    );
  }

  // ── Loading State ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100%', background: 'var(--bg-dark, #0a1420)' }}>
        <HeroSkeleton />
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
          <div style={{ height: '2.5rem', width: '60%', borderRadius: '8px', background: 'rgba(255,255,255,0.08)', marginBottom: '1rem' }} />
          <div style={{ height: '1rem', width: '30%', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', marginBottom: '2rem' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: '1rem' }}>
            {[1, 2, 3].map((i) => <LocationSkeleton key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  if (!location) return null;

  const coverImage = imgError || !location.coverImage
    ? null
    : location.coverImage;
  const catColor = categoryColor(location.category);
  const gallery = location.gallery || [];
  const highlights = location.highlights || [];
  const visitInfo = location.visitingInformation || {};

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg-dark, #0a1420)', fontFamily: 'var(--font-body, "Plus Jakarta Sans", sans-serif)' }}>

      {/* ── Lightbox ─────────────────────────────────────────────────────── */}
      {lightboxSrc && (
        <div
          onClick={() => setLightboxSrc(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out', padding: '2rem' }}
        >
          <img src={lightboxSrc} alt="Gallery" style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: '12px', objectFit: 'contain', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }} />
        </div>
      )}

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div style={{ position: 'relative', height: '480px', overflow: 'hidden' }}>
        {coverImage ? (
          <img
            src={coverImage}
            alt={location.name}
            loading="eager"
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', background: `linear-gradient(135deg, ${catColor}22 0%, #0a1420 100%)` }} />
        )}

        {/* Gradient overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,20,32,1) 0%, rgba(10,20,32,0.5) 50%, transparent 100%)' }} />

        {/* Back button */}
        <button
          onClick={() => navigate('/dashboard/feature1')}
          style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '50px', color: '#fff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600', zIndex: 10 }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        {/* Category badge */}
        <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', padding: '0.4rem 1rem', background: catColor, borderRadius: '50px', fontSize: '0.75rem', fontWeight: '800', color: '#fff', textTransform: 'uppercase', letterSpacing: '0.08em', zIndex: 10 }}>
          {location.category}
        </div>

        {/* Hero content */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '2rem 2rem 2.5rem', zIndex: 10 }}>
          <div style={{ maxWidth: '800px' }}>
            <h1 style={{ margin: '0 0 0.6rem', fontSize: 'clamp(1.8rem, 4vw, 3rem)', fontWeight: '800', color: '#fff', fontFamily: 'var(--font-heading, Outfit, sans-serif)', lineHeight: 1.1, textShadow: '0 2px 20px rgba(0,0,0,0.5)' }}>
              {location.name}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem' }}>
              <MapPin size={15} style={{ flexShrink: 0 }} />
              <span>{location.address || location.district || 'Cox\'s Bazar'}</span>
            </div>
          </div>
        </div>

        {/* Favourite button (bottom-right) */}
        <div style={{ position: 'absolute', bottom: '2.5rem', right: '2rem', zIndex: 10 }}>
          <FavouriteButton locationId={location._id} size="lg" />
        </div>
      </div>

      {/* ── Main Content ─────────────────────────────────────────────────── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>

        {/* Grid: Description + Info sidebar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: '3rem', alignItems: 'start' }}>

          {/* Left column */}
          <div>
            {/* Short description */}
            {location.shortDescription && (
              <p style={{ margin: '0 0 1.5rem', fontSize: '1.1rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.75, fontStyle: 'italic', borderLeft: `3px solid ${catColor}`, paddingLeft: '1rem' }}>
                {location.shortDescription}
              </p>
            )}

            {/* Full description */}
            {location.description && (
              <section style={{ marginBottom: '2.5rem' }}>
                <SectionLabel><Info size={14} /> About</SectionLabel>
                <p style={{ margin: 0, fontSize: '0.97rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.9 }}>
                  {location.description}
                </p>
              </section>
            )}

            {/* Highlights */}
            {highlights.length > 0 && (
              <section style={{ marginBottom: '2.5rem' }}>
                <SectionLabel><Star size={14} /> Highlights</SectionLabel>
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {highlights.map((h, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px' }}>
                      <span style={{ width: '24px', height: '24px', borderRadius: '50%', background: `${catColor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <ChevronRight size={13} color={catColor} />
                      </span>
                      <span style={{ fontSize: '0.92rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.6 }}>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Tags */}
            {location.tags && location.tags.length > 0 && (
              <section style={{ marginBottom: '2.5rem' }}>
                <SectionLabel>Tags</SectionLabel>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {location.tags.map((tag) => (
                    <span key={tag} style={{ padding: '0.3rem 0.9rem', background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '50px', fontSize: '0.8rem', color: '#38bdf8', fontWeight: '600' }}>
                      #{tag}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Gallery */}
            {gallery.length > 0 && (
              <section style={{ marginBottom: '2.5rem' }}>
                <SectionLabel><ImageIcon size={14} /> Gallery</SectionLabel>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  {gallery.map((imgUrl, i) => (
                    <div
                      key={i}
                      onClick={() => setLightboxSrc(imgUrl)}
                      style={{ aspectRatio: '4/3', borderRadius: '12px', overflow: 'hidden', cursor: 'zoom-in', background: '#0d1f30', border: '1px solid rgba(255,255,255,0.07)' }}
                    >
                      <img
                        src={imgUrl}
                        alt={`${location.name} ${i + 1}`}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.05)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'sticky', top: '2rem' }}>

            {/* Visiting information card */}
            {Object.keys(visitInfo).length > 0 && (
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '1.75rem', backdropFilter: 'blur(12px)' }}>
                <h3 style={{ margin: '0 0 1.25rem', fontSize: '0.95rem', fontWeight: '700', color: '#fff', fontFamily: 'var(--font-heading, Outfit, sans-serif)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={16} color={catColor} />
                  Visitor Info
                </h3>
                <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {visitInfo.bestSeason && (
                    <InfoRow label="Best Season" value={visitInfo.bestSeason} />
                  )}
                  {visitInfo.openingHours && (
                    <InfoRow label="Hours" value={visitInfo.openingHours} />
                  )}
                  {visitInfo.entryFee && (
                    <InfoRow label="Entry Fee" value={visitInfo.entryFee} />
                  )}
                  {visitInfo.howToReach && (
                    <InfoRow label="How to Reach" value={visitInfo.howToReach} />
                  )}
                  {visitInfo.nearbyAttractions && visitInfo.nearbyAttractions.length > 0 && (
                    <InfoRow label="Nearby" value={visitInfo.nearbyAttractions.join(', ')} />
                  )}
                </dl>

                {visitInfo.tips && visitInfo.tips.length > 0 && (
                  <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                    <p style={{ margin: '0 0 0.75rem', fontSize: '0.78rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Tips</p>
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {visitInfo.tips.map((tip, i) => (
                        <li key={i} style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.6, paddingLeft: '0.75rem', borderLeft: `2px solid ${catColor}44` }}>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Location/Map stub */}
            {(location.lat && location.lng) && (
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '1.5rem' }}>
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.78rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Coordinates</p>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>
                  {location.lat.toFixed(4)}° N, {location.lng.toFixed(4)}° E
                </p>
              </div>
            )}

            {/* Save CTA */}
            <div style={{ background: `linear-gradient(135deg, ${catColor}18, transparent)`, border: `1px solid ${catColor}33`, borderRadius: '20px', padding: '1.5rem', textAlign: 'center' }}>
              <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>
                {isSaved(location._id)
                  ? '✓ This place is in your saved collection.'
                  : 'Save this place to revisit it anytime from your collection.'}
              </p>
              <FavouriteButton locationId={location._id} size="md" />
            </div>
          </div>
        </div>

        {/* ── Related Locations ───────────────────────────────────────────── */}
        {(relatedLoading || related.length > 0) && (
          <section style={{ marginTop: '4rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '700', color: '#fff', fontFamily: 'var(--font-heading, Outfit, sans-serif)' }}>
                More {location.category}s to Explore
              </h2>
              <Link
                to="/dashboard/feature1"
                style={{ fontSize: '0.85rem', color: '#38bdf8', textDecoration: 'none', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                See All <ChevronRight size={15} />
              </Link>
            </div>
            {relatedLoading ? (
              <LocationSkeletonGrid count={3} />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
                {related.map((loc) => (
                  <LocationCard key={loc._id} location={loc} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Responsive override */}
      <style>{`
        @media (max-width: 900px) {
          .details-grid { grid-template-columns: 1fr !important; }
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
};

// ── Helper: Info Row ──────────────────────────────────────────────────────────
const InfoRow = ({ label, value }) => (
  <div>
    <dt style={{ fontSize: '0.75rem', fontWeight: '700', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.25rem' }}>{label}</dt>
    <dd style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.5 }}>{value}</dd>
  </div>
);

export default LocationDetails;
