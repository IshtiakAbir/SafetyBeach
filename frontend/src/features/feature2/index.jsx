import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CloudSun, Siren, Headset, Toilet, Star } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import WeatherPage from './WeatherPage';
import SOSPage from './sos/SOSPage';
import ResponderConsole from './sos/ResponderConsole';
import FacilitiesPage from './facilities/FacilitiesPage';
import ReviewsPage from './reviews/ReviewsPage';

/**
 * Feature 2 (Member 2) entry — /dashboard/feature2
 * Tabs live in the URL (?tab=facilities, ?tab=reviews&type=Location&id=…) so they
 * can be linked/bookmarked without touching the shared App.jsx router.
 */
export default function Feature2Entry() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';

  const tabs = [
    { id: 'weather', label: 'Weather & Alerts', icon: CloudSun },
    { id: 'facilities', label: 'Beach Facilities', icon: Toilet },
    { id: 'reviews', label: 'Ratings & Reviews', icon: Star },
    { id: 'sos', label: 'Emergency SOS', icon: Siren, danger: true },
    ...(isAdmin ? [{ id: 'console', label: 'Responder Console', icon: Headset }] : [])
  ];
  const requested = params.get('tab');
  const tab = tabs.some((t) => t.id === requested) ? requested : 'weather';

  // Open the reviews tab on a specific place/service
  const openReviews = useCallback((type, id) => {
    setParams({ tab: 'reviews', type, id: String(id) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [setParams]);

  const clearReview = useCallback(() => setParams({ tab: 'reviews' }), [setParams]);

  const reviewType = params.get('type');
  const selected = params.get('id') && ['Location', 'Service'].includes(reviewType)
    ? { type: reviewType, id: params.get('id') }
    : null;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px 64px' }}>
      <nav role="tablist" aria-label="Beach safety tools" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {tabs.map(({ id, label, icon: Icon, danger }) => {
          const on = tab === id;
          const color = danger ? '#ef4444' : '#0284c7';
          return (
            <button
              key={id}
              role="tab"
              aria-selected={on}
              type="button"
              onClick={() => setParams(id === 'weather' ? {} : { tab: id })}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.6rem 1.1rem', borderRadius: 999, cursor: 'pointer',
                fontWeight: 700, fontSize: '0.9rem',
                background: on ? color : 'rgba(255,255,255,0.05)',
                color: on ? '#fff' : danger ? '#fca5a5' : 'var(--text-secondary)',
                border: `1px solid ${on ? color : danger ? 'rgba(239,68,68,0.45)' : 'rgba(255,255,255,0.12)'}`,
                boxShadow: on ? `0 6px 18px ${color}55` : 'none'
              }}
            >
              <Icon size={17} /> {label}
            </button>
          );
        })}
      </nav>

      {tab === 'weather' && <WeatherPage />}
      {tab === 'facilities' && <FacilitiesPage isAdmin={isAdmin} onReview={openReviews} />}
      {tab === 'reviews' && <ReviewsPage selected={selected} onSelect={openReviews} onClear={clearReview} isAdmin={isAdmin} />}
      {tab === 'sos' && <SOSPage />}
      {tab === 'console' && isAdmin && <ResponderConsole />}
    </div>
  );
}
