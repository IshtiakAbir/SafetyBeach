import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, ShieldAlert, LayoutGrid } from 'lucide-react';
import reviewsApi from './reviewsApi';
import TargetReviews from './components/TargetReviews';
import ReviewItem from './components/ReviewItem';
import PlaceTile from './components/PlaceTile';
import { card, input, button, muted } from '../shared/ui';
import { TARGET_CATEGORIES } from './constants';

/**
 * Module 4 — Rating & Review System
 * Photo grid of beaches, hotels, restaurants, attractions and tourism services.
 * Open one to read reviews and write your own.
 */
export default function ReviewsPage({ selected, onSelect, onClear, isAdmin }) {
  const [view, setView] = useState('browse'); // browse | mine | moderation
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [sort, setSort] = useState('top');
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  // Load everything once per search/sort; filter by category locally so tab counts stay visible
  useEffect(() => {
    setLoading(true);
    reviewsApi.targets({ q: debouncedQ, sort })
      .then((r) => { setAll(r.data || []); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [debouncedQ, sort, refreshKey]);

  const counts = useMemo(() => {
    const c = {};
    all.forEach((t) => { c[t.category] = (c[t.category] || 0) + 1; });
    return c;
  }, [all]);
  const items = category ? all.filter((t) => t.category === category) : all;
  const refreshList = useCallback(() => setRefreshKey((k) => k + 1), []);

  // Detail view
  if (selected?.id && view === 'browse') {
    return (
      <TargetReviews key={`${selected.type}-${selected.id}`} targetType={selected.type} targetId={selected.id}
        isAdmin={isAdmin} onChanged={refreshList} onBack={onClear} />
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>Ratings & Reviews</h2>
          <p style={{ ...muted, margin: '0.25rem 0 0' }}>Real experiences from travellers — find the best places, then share yours.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, marginLeft: 'auto', padding: 4, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          {[['browse', 'Explore', LayoutGrid], ['mine', 'My reviews'], ...(isAdmin ? [['moderation', 'Moderation', ShieldAlert]] : [])].map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.45rem 0.9rem', borderRadius: 9, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem', fontFamily: 'inherit',
                background: view === id ? '#d97706' : 'transparent', color: view === id ? '#fff' : 'var(--text-secondary)' }}>
              {Icon && <Icon size={14} />} {label}
            </button>
          ))}
        </div>
      </div>

      {view === 'mine' && <MyReviews onOpen={(r) => { setView('browse'); onSelect(r.targetType, r.target); }} />}
      {view === 'moderation' && isAdmin && <Moderation />}

      {view === 'browse' && (
        <>
          {/* Search + category tabs */}
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 320px' }}>
                <Search size={17} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search beaches, hotels, restaurants…" aria-label="Search places"
                  style={{ ...input, padding: '0.8rem 1rem 0.8rem 2.6rem', fontSize: '0.95rem', borderRadius: 12 }} />
              </div>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" style={{ ...input, width: 'auto', borderRadius: 12 }}>
                <option value="top">Top rated</option>
                <option value="most">Most reviewed</option>
                <option value="name">A → Z</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
              {[{ value: '', label: 'All', icon: LayoutGrid, color: '#0284c7' }, ...TARGET_CATEGORIES].map(({ value, label, icon: Icon, color }) => {
                const on = category === value;
                const n = value ? counts[value] || 0 : all.length;
                return (
                  <button key={label} type="button" onClick={() => setCategory(value)} aria-pressed={on}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.55rem 0.95rem', borderRadius: 12, cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: 700, fontSize: '0.86rem', fontFamily: 'inherit',
                      background: on ? `${color}26` : 'rgba(255,255,255,0.04)', color: on ? '#fff' : 'var(--text-secondary)',
                      border: `1px solid ${on ? color : 'rgba(255,255,255,0.1)'}` }}>
                    <Icon size={16} color={color} /> {label}
                    <span style={{ fontSize: '0.72rem', padding: '0.05rem 0.45rem', borderRadius: 999, background: 'rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}>{n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p style={{ color: '#fca5a5', margin: 0 }}>{error}</p>}
          {loading && all.length === 0 && <p style={muted}>Loading places…</p>}
          {!loading && items.length === 0 && <div style={{ ...card, ...muted, textAlign: 'center' }}>Nothing found{q ? ` for “${q}”` : ''}.</div>}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem', opacity: loading ? 0.6 : 1 }}>
            {items.map((t) => <PlaceTile key={t._id} item={t} onOpen={(x) => onSelect(x.targetType, x._id)} />)}
          </div>
        </>
      )}
      <style>{`.f2-tile:hover { transform: translateY(-3px); border-color: rgba(251,191,36,0.45) !important; box-shadow: 0 10px 28px rgba(0,0,0,0.35); }
        .f2-tile:focus-visible { outline: 2px solid #fbbf24; outline-offset: 2px; }`}</style>
    </div>
  );
}

/** The signed-in traveller's own reviews. */
function MyReviews({ onOpen }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => reviewsApi.mine().then((r) => setItems(r.data)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const remove = async (r) => {
    try { await reviewsApi.remove(r._id); load(); } catch (e) { setError(e.message); }
  };

  if (error) return <p style={{ color: '#fca5a5' }}>{error}</p>;
  if (!items) return <p style={muted}>Loading your reviews…</p>;
  if (!items.length) return <div style={{ ...card, ...muted, textAlign: 'center', padding: '2rem' }}>You haven't written any reviews yet. Open a place in Explore and share your experience!</div>;

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxWidth: 820 }}>
      {items.map((r) => <ReviewItem key={r._id} review={r} showTarget onEdit={() => onOpen(r)} onDelete={remove} />)}
    </div>
  );
}

/** Admin: reported / hidden reviews. */
function Moderation() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => reviewsApi.reported().then((r) => setItems(r.data)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const act = async (id, body) => {
    try { await reviewsApi.moderate(id, body); load(); } catch (e) { setError(e.message); }
  };
  const del = async (id) => {
    try { await reviewsApi.remove(id); load(); } catch (e) { setError(e.message); }
  };

  if (error) return <p style={{ color: '#fca5a5' }}>{error}</p>;
  if (!items) return <p style={muted}>Loading…</p>;
  if (!items.length) return <div style={{ ...card, ...muted, textAlign: 'center', padding: '2rem' }}>No reported reviews. 🎉</div>;

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxWidth: 900 }}>
      {items.map((r) => (
        <div key={r._id} style={{ ...card, display: 'grid', gap: '0.5rem', borderLeft: `4px solid ${r.status === 'HIDDEN' ? '#ef4444' : '#f59e0b'}` }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.85rem' }}>
            <strong style={{ color: '#fff' }}>{r.targetName}</strong>
            <span style={{ color: 'var(--text-muted)' }}>by {r.userName} · {r.rating}★</span>
            <span style={{ marginLeft: 'auto', color: r.status === 'HIDDEN' ? '#fca5a5' : '#fcd34d', fontWeight: 800 }}>{r.status} · {r.reportCount} report(s)</span>
          </div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{r.comment}</p>
          {r.reports?.length > 0 && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Reasons: {[...new Set(r.reports.map((x) => x.reason))].join(' · ')}</div>}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {r.status === 'HIDDEN'
              ? <button type="button" onClick={() => act(r._id, { status: 'PUBLISHED', clearReports: true })} style={button('#16a34a')}>Restore & clear reports</button>
              : <button type="button" onClick={() => act(r._id, { status: 'HIDDEN' })} style={button('#b45309')}>Hide</button>}
            {r.status === 'PUBLISHED' && <button type="button" onClick={() => act(r._id, { status: 'PUBLISHED', clearReports: true })} style={button('rgba(255,255,255,0.06)', true)}>Dismiss reports</button>}
            <button type="button" onClick={() => del(r._id)} style={button('#b91c1c')}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}
