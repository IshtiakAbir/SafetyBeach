import { useCallback, useEffect, useMemo, useState } from 'react';
import { LocateFixed, RefreshCw, ShieldAlert, Star, Navigation, Info, LayoutGrid } from 'lucide-react';
import facilityApi from './facilityApi';
import FacilityCard from './components/FacilityCard';
import FacilityModal from './components/FacilityModal';
import PlaceImage from '../shared/PlaceImage';
import { card, muted } from '../shared/ui';
import { FACILITY_TYPES, TYPE_ORDER, STATUS } from './constants';

const REFRESH_MS = 60000;
const healthColor = (usable, total) => (!total ? '#64748b' : usable === 0 ? '#ef4444' : usable === total ? '#22c55e' : '#f59e0b');

/**
 * Module 3 — Beach Facility Availability & Status Tracker
 * 1) pick a beach (photo cards)  2) see what's working at a glance  3) filter by type
 * 4) tap a facility for details or "Update" to report what you see.
 */
export default function FacilitiesPage({ isAdmin, onReview }) {
  const [beaches, setBeaches] = useState([]);
  const [beachSlug, setBeachSlug] = useState('');
  const [mode, setMode] = useState('beach'); // beach | near | attention
  const [myPos, setMyPos] = useState(null);
  const [locating, setLocating] = useState(false);
  const [nearest, setNearest] = useState([]);

  const [type, setType] = useState('');
  const [workingOnly, setWorkingOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [accessible, setAccessible] = useState(false);
  const [free, setFree] = useState(false);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [open, setOpen] = useState(null); // { facility, report }

  const loadBeaches = useCallback(() =>
    facilityApi.beaches().then((r) => {
      const list = r.data || [];
      setBeaches(list);
      setBeachSlug((cur) => cur || list.find((b) => b.beachSlug === 'laboni-beach')?.beachSlug || list[0]?.beachSlug || '');
    }).catch((e) => setError(e.message)), []);

  // Fetch the whole beach / area once; type & toggle filters are applied locally (instant)
  const loadList = useCallback(async () => {
    try {
      let res;
      if (mode === 'attention') res = await facilityApi.attention();
      else if (mode === 'near' && myPos) res = await facilityApi.list({ lat: myPos.lat, lng: myPos.lng, radiusKm: 3 });
      else if (beachSlug) res = await facilityApi.list({ beach: beachSlug });
      else return;
      setItems(res.data || []);
      setError('');
      setUpdatedAt(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [mode, myPos, beachSlug]);

  useEffect(() => { loadBeaches(); }, [loadBeaches]);
  useEffect(() => { setLoading(true); loadList(); }, [loadList]);
  useEffect(() => {
    const t = setInterval(() => { loadList(); loadBeaches(); }, REFRESH_MS);
    return () => clearInterval(t);
  }, [loadList, loadBeaches]);
  useEffect(() => {
    if (mode !== 'near' || !myPos) { setNearest([]); return; }
    facilityApi.nearest(myPos).then((r) => setNearest(r.data || [])).catch(() => setNearest([]));
  }, [mode, myPos, updatedAt]);

  const locateMe = () => {
    if (!navigator.geolocation) { setError('Location is not supported by your browser.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setMyPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setMode('near'); setLocating(false); },
      () => { setError('Could not get your location — allow location access or pick a beach.'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };
  const pickBeach = (slug) => { setMode('beach'); setBeachSlug(slug); setType(''); };
  const refreshAll = useCallback(() => { loadList(); loadBeaches(); }, [loadList, loadBeaches]);
  const closeModal = useCallback(() => setOpen(null), []);
  const openFacility = useCallback((facility, report) => setOpen({ facility, report }), []);

  const beach = useMemo(() => beaches.find((b) => b.beachSlug === beachSlug), [beaches, beachSlug]);

  // Counts per type for the tabs (from the unfiltered list)
  const typeCounts = useMemo(() => Object.fromEntries(TYPE_ORDER.map((t) => {
    const list = items.filter((f) => f.type === t);
    return [t, { total: list.length, usable: list.filter((f) => ['AVAILABLE', 'LIMITED'].includes(f.status)).length }];
  })), [items]);

  const visible = items.filter((f) =>
    (!type || f.type === type) &&
    (!workingOnly || ['AVAILABLE', 'LIMITED'].includes(f.status)) &&
    (!openNow || f.openNow) && (!accessible || f.wheelchairAccessible) && (!free || !f.fee));

  // Group by type when showing all types at one beach
  const groups = !type && mode === 'beach'
    ? TYPE_ORDER.map((t) => ({ type: t, list: visible.filter((f) => f.type === t) })).filter((g) => g.list.length)
    : [{ type: null, list: visible }];

  const totalUsable = beach ? beach.counts.available + beach.counts.limited : 0;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Title row */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>Beach Facilities</h2>
          <p style={{ ...muted, margin: '0.25rem 0 0' }}>Check what's working before you go — toilets, changing rooms, showers, water and first aid.</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{updatedAt ? `Live · ${updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</span>
          <button type="button" onClick={refreshAll} aria-label="Refresh" title="Refresh" style={iconBtn}><RefreshCw size={15} /></button>
          {isAdmin && (
            <button type="button" onClick={() => setMode('attention')} style={{ ...pill(mode === 'attention', '#b91c1c') }}>
              <ShieldAlert size={14} /> Needs attention
            </button>
          )}
        </div>
      </div>

      {/* Beach picker — photo cards */}
      <div style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(170px, 1fr)', gap: '0.75rem', overflowX: 'auto', paddingBottom: 4 }}>
        {beaches.map((b) => {
          const usable = b.counts.available + b.counts.limited;
          const on = mode === 'beach' && beachSlug === b.beachSlug;
          return (
            <button key={b.beachSlug} type="button" onClick={() => pickBeach(b.beachSlug)} aria-pressed={on}
              style={{ padding: 0, border: `2px solid ${on ? '#38bdf8' : 'transparent'}`, borderRadius: 16, cursor: 'pointer', background: 'none', boxShadow: on ? '0 8px 24px rgba(56,189,248,0.25)' : 'none', fontFamily: 'inherit' }}>
              <PlaceImage src={b.coverImage} alt={b.name} height={110} overlay radius={14} icon={FACILITY_TYPES.SHOWER.icon}>
                <div style={{ position: 'absolute', left: 10, right: 10, bottom: 9, textAlign: 'left' }}>
                  <div style={{ color: '#fff', fontWeight: 800, fontSize: '0.92rem', textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}>{b.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <span style={{ flex: 1, height: 5, borderRadius: 99, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                      <span style={{ display: 'block', height: '100%', width: `${(usable / (b.counts.total || 1)) * 100}%`, background: healthColor(usable, b.counts.total) }} />
                    </span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#e2e8f0' }}>{usable}/{b.counts.total}</span>
                  </div>
                </div>
              </PlaceImage>
            </button>
          );
        })}
        <button type="button" onClick={locateMe} disabled={locating} aria-pressed={mode === 'near'}
          style={{ minHeight: 114, borderRadius: 16, cursor: 'pointer', fontFamily: 'inherit', display: 'grid', placeItems: 'center', gap: 4, padding: '0.5rem',
            background: mode === 'near' ? 'rgba(22,163,74,0.18)' : 'rgba(255,255,255,0.03)', border: `2px ${mode === 'near' ? 'solid #22c55e' : 'dashed rgba(255,255,255,0.18)'}`, color: '#e2e8f0' }}>
          <LocateFixed size={22} color="#4ade80" />
          <span style={{ fontWeight: 800, fontSize: '0.88rem' }}>{locating ? 'Locating…' : 'Near me'}</span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>within 3 km</span>
        </button>
      </div>
      {beaches.length === 0 && !loading && <p style={{ margin: 0, color: '#fcd34d', fontSize: '0.88rem' }}>No facilities found yet. Restart the backend once so the sample facilities are seeded.</p>}

      {/* Selected beach banner */}
      {mode === 'beach' && beach && (
        <PlaceImage src={beach.coverImage} alt={beach.name} height={190} overlay radius={18} icon={FACILITY_TYPES.SHOWER.icon}>
          <div style={{ position: 'absolute', left: 22, right: 22, bottom: 18, display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 260px' }}>
              <h3 style={{ margin: 0, color: '#fff', fontSize: '1.7rem', fontFamily: 'var(--font-heading)', textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>{beach.name}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                {beach.rating?.count ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fde68a', fontWeight: 700, fontSize: '0.88rem' }}>
                    <Star size={15} fill="#fbbf24" color="#fbbf24" /> {beach.rating.average.toFixed(1)} <span style={{ color: '#cbd5e1', fontWeight: 500 }}>({beach.rating.count} reviews)</span>
                  </span>
                ) : <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>No reviews yet</span>}
                {beach.beachId && (
                  <button type="button" onClick={() => onReview('Location', beach.beachId)}
                    style={{ padding: '0.3rem 0.75rem', borderRadius: 999, border: '1px solid rgba(251,191,36,0.6)', background: 'rgba(2,6,23,0.5)', color: '#fde68a', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                    Rate this beach
                  </button>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Stat value={totalUsable} label="working" color="#22c55e" total={beach.counts.total} />
              {beach.counts.limited > 0 && <Stat value={beach.counts.limited} label="limited" color="#f59e0b" />}
              {beach.counts.outOfService > 0 && <Stat value={beach.counts.outOfService} label="out of service" color="#ef4444" />}
            </div>
          </div>
        </PlaceImage>
      )}

      {/* Nearest usable (near me) */}
      {mode === 'near' && nearest.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
          {nearest.map(({ type: t, facility: f }) => {
            const meta = FACILITY_TYPES[t];
            const Icon = meta.icon;
            return (
              <button key={t} type="button" disabled={!f} onClick={() => f && openFacility(f, false)}
                style={{ ...card, padding: '0.9rem', textAlign: 'left', cursor: f ? 'pointer' : 'default', color: 'inherit', fontFamily: 'inherit', display: 'grid', gap: 6 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#fff', fontSize: '0.88rem' }}>
                  <Icon size={18} color={meta.color} /> Nearest {meta.single.toLowerCase()}
                </span>
                {f ? (
                  <>
                    <span style={{ fontSize: '1.3rem', fontWeight: 900, color: STATUS[f.status].color }}>
                      <Navigation size={14} /> {f.distanceKm < 1 ? `${Math.round(f.distanceKm * 1000)} m` : `${f.distanceKm} km`}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{f.name} · {f.beachName}</span>
                  </>
                ) : <span style={{ fontSize: '0.8rem', color: '#fca5a5' }}>None working nearby</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Type tabs + quick filters */}
      <div style={{ display: 'grid', gap: '0.7rem' }}>
        {mode !== 'attention' && (
          <div role="tablist" aria-label="Facility type" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
            <TypeTab on={!type} onClick={() => setType('')} icon={LayoutGrid} color="#38bdf8" label="All" count={`${items.length}`} />
            {TYPE_ORDER.map((t) => {
              const m = FACILITY_TYPES[t];
              const c = typeCounts[t];
              return (
                <TypeTab key={t} on={type === t} onClick={() => setType(type === t ? '' : t)} icon={m.icon} color={m.color} label={m.label}
                  count={c.total ? `${c.usable}/${c.total}` : '0'} countColor={healthColor(c.usable, c.total)} disabled={!c.total} />
              );
            })}
          </div>
        )}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginRight: 2 }}>Show only:</span>
          <button type="button" onClick={() => setWorkingOnly((v) => !v)} aria-pressed={workingOnly} style={pill(workingOnly, '#16a34a')}>Working</button>
          <button type="button" onClick={() => setOpenNow((v) => !v)} aria-pressed={openNow} style={pill(openNow, '#16a34a')}>Open now</button>
          <button type="button" onClick={() => setFree((v) => !v)} aria-pressed={free} style={pill(free, '#16a34a')}>Free</button>
          <button type="button" onClick={() => setAccessible((v) => !v)} aria-pressed={accessible} style={pill(accessible, '#0ea5e9')}>Wheelchair accessible</button>
        </div>
      </div>

      {error && <p style={{ color: '#fca5a5', margin: 0 }}>{error}</p>}
      {loading && items.length === 0 && <p style={muted}>Checking facility status…</p>}
      {!loading && visible.length === 0 && (
        <div style={{ ...card, ...muted, textAlign: 'center', padding: '2rem' }}>
          {mode === 'attention' ? 'Nothing needs attention right now. 🎉' : 'No facilities match these filters.'}
        </div>
      )}

      {/* Facility list */}
      {groups.map(({ type: gType, list }) => {
        const m = gType ? FACILITY_TYPES[gType] : null;
        const usable = list.filter((f) => ['AVAILABLE', 'LIMITED'].includes(f.status)).length;
        return (
          <section key={gType || 'all'} style={{ display: 'grid', gap: '0.7rem' }}>
            {m && (
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontSize: '1rem' }}>
                <m.icon size={18} color={m.color} /> {m.label}
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: healthColor(usable, list.length) }}>{usable} of {list.length} working</span>
              </h4>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.85rem' }}>
              {list.map((f) => <FacilityCard key={f._id} facility={f} showBeach={mode !== 'beach'} onOpen={openFacility} />)}
            </div>
          </section>
        );
      })}

      <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-dim)', display: 'flex', gap: 6, alignItems: 'flex-start' }}>
        <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
        Statuses come from beach staff and traveller updates. A traveller update changes the status once 2 different travellers agree. In an emergency use the SOS tab or call 999.
      </p>

      {open && <FacilityModal facility={open.facility} startWithReport={open.report} isAdmin={isAdmin} onClose={closeModal} onUpdated={refreshAll} />}
      <style>{`.f2-fac-card:hover, .f2-fac-card:focus-visible { border-color: rgba(56,189,248,0.5) !important; transform: translateY(-2px); outline: none; }`}</style>
    </div>
  );
}

function Stat({ value, label, color, total }) {
  return (
    <div style={{ padding: '0.55rem 0.85rem', borderRadius: 12, background: 'rgba(2,6,23,0.65)', backdropFilter: 'blur(8px)', border: `1px solid ${color}66`, textAlign: 'center', minWidth: 74 }}>
      <div style={{ fontSize: '1.45rem', fontWeight: 900, color, lineHeight: 1 }}>
        {value}{total != null && <span style={{ fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 600 }}>/{total}</span>}
      </div>
      <div style={{ fontSize: '0.7rem', color: '#e2e8f0', marginTop: 3 }}>{label}</div>
    </div>
  );
}

function TypeTab({ on, onClick, icon: Icon, color, label, count, countColor, disabled }) {
  return (
    <button type="button" role="tab" aria-selected={on} onClick={onClick} disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.6rem 0.95rem', borderRadius: 12, whiteSpace: 'nowrap', fontFamily: 'inherit',
        cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.45 : 1, fontWeight: 700, fontSize: '0.86rem',
        background: on ? `${color}26` : 'rgba(255,255,255,0.04)', color: on ? '#fff' : 'var(--text-secondary)',
        border: `1px solid ${on ? color : 'rgba(255,255,255,0.1)'}`
      }}>
      <Icon size={17} color={color} /> {label}
      <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '0.05rem 0.45rem', borderRadius: 999, background: 'rgba(255,255,255,0.08)', color: countColor || 'var(--text-muted)' }}>{count}</span>
    </button>
  );
}

const pill = (on, color) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.35rem 0.8rem', borderRadius: 999, cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, fontFamily: 'inherit',
  background: on ? `${color}33` : 'transparent', color: on ? '#fff' : 'var(--text-secondary)', border: `1px solid ${on ? color : 'rgba(255,255,255,0.14)'}`
});
const iconBtn = { width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 10, border: '1px solid rgba(255,255,255,0.14)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' };
