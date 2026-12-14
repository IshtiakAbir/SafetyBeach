import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Phone, MapPin, Users, ExternalLink } from 'lucide-react';
import sosApi from './sosApi';
import LocationMap from './components/LocationMap';
import { STATUS_STYLES, RESPONDER_LABELS, emergencyLabel, mapsLink, timeAgo } from './constants';

const POLL_MS = 8000;
const FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'all', label: 'All' }
];
const NEXT_ACTIONS = {
  PENDING: ['ACKNOWLEDGED', 'EN_ROUTE', 'RESOLVED'],
  ACKNOWLEDGED: ['EN_ROUTE', 'RESOLVED'],
  EN_ROUTE: ['RESOLVED'],
  RESOLVED: [],
  CANCELLED: []
};

/**
 * Responder Console (admin role) — live list of SOS requests with location,
 * alerted responders and status controls. Auto-refreshes every 8 s.
 */
export default function ResponderConsole() {
  const [filter, setFilter] = useState('active');
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [assignTo, setAssignTo] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const knownIds = useRef(new Set());

  const load = useCallback(async () => {
    try {
      const res = await sosApi.adminList(filter);
      const incoming = res.data || [];
      // Beep + vibrate when a brand-new PENDING SOS appears
      const fresh = incoming.filter((s) => s.status === 'PENDING' && !knownIds.current.has(s._id));
      if (knownIds.current.size > 0 && fresh.length) alertBeep();
      incoming.forEach((s) => knownIds.current.add(s._id));
      setItems(incoming);
      setCounts(res.counts || {});
      setError('');
      setUpdatedAt(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const selected = items.find((s) => s._id === selectedId) || items[0] || null;

  const updateStatus = async (status) => {
    if (!selected) return;
    setBusy(true);
    try {
      await sosApi.adminUpdateStatus(selected._id, { status, note: note.trim() || undefined, responderId: assignTo || undefined });
      setNote('');
      setAssignTo('');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const activeCount = (counts.PENDING || 0) + (counts.ACKNOWLEDGED || 0) + (counts.EN_ROUTE || 0);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>Responder Console</h2>
        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: activeCount ? '#fca5a5' : '#86efac', background: activeCount ? 'rgba(239,68,68,.15)' : 'rgba(34,197,94,.12)', padding: '0.25rem 0.7rem', borderRadius: 999 }}>
          {activeCount} active
        </span>
        <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()} · auto-refresh 8 s` : ''}
        </span>
        <button type="button" onClick={load} style={chip(false)}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        {FILTERS.map((f) => (
          <button key={f.value} type="button" onClick={() => { setFilter(f.value); setSelectedId(null); }} style={chip(filter === f.value)}>
            {f.label}{f.value !== 'active' && f.value !== 'all' && counts[f.value] ? ` (${counts[f.value]})` : ''}
          </button>
        ))}
      </div>

      {error && <p style={{ color: '#fca5a5', margin: 0 }}>{error}</p>}
      {loading && <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading SOS requests…</p>}
      {!loading && items.length === 0 && (
        <div style={{ ...card, textAlign: 'center', color: 'var(--text-muted)' }}>No SOS requests in this view. 🌊 All calm.</div>
      )}

      {items.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 360px) 1fr', gap: '1.25rem', alignItems: 'start' }} className="f2-console-grid">
          {/* List */}
          <div style={{ display: 'grid', gap: '0.5rem', maxHeight: 640, overflowY: 'auto', paddingRight: 4 }}>
            {items.map((s) => {
              const st = STATUS_STYLES[s.status];
              const on = selected?._id === s._id;
              return (
                <button key={s._id} type="button" onClick={() => setSelectedId(s._id)} style={{
                  textAlign: 'left', cursor: 'pointer', padding: '0.8rem 0.9rem', borderRadius: 12,
                  background: on ? 'rgba(56,189,248,0.1)' : 'var(--surface-card)',
                  border: `1px solid ${on ? 'var(--glass-border-hover)' : 'var(--glass-border)'}`,
                  borderLeft: `4px solid ${st?.color}`, color: 'inherit'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ color: '#fff', fontSize: '0.9rem' }}>{emergencyLabel(s.emergencyType)}</strong>
                    <span style={{ fontSize: '0.72rem', color: st?.color, fontWeight: 800 }}>{s.status.replace('_', ' ')}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>{s.userName} · {s.nearestPlace?.name || 'Unknown area'}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginTop: 3 }}>Raised {timeAgo(s.createdAt)} · location {timeAgo(s.lastLocationAt || s.updatedAt)}</div>
                </button>
              );
            })}
          </div>

          {/* Detail */}
          {selected && <Detail sos={selected} busy={busy} note={note} setNote={setNote} assignTo={assignTo} setAssignTo={setAssignTo} onStatus={updateStatus} />}
        </div>
      )}
      <style>{`@media (max-width: 760px) { .f2-console-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

function Detail({ sos, busy, note, setNote, assignTo, setAssignTo, onStatus }) {
  const [lng, lat] = sos.location.coordinates;
  const actions = NEXT_ACTIONS[sos.status] || [];

  return (
    <div style={{ ...card, display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, color: '#fff', fontSize: '1.15rem' }}>{emergencyLabel(sos.emergencyType)}</h3>
        <span style={{ color: STATUS_STYLES[sos.status]?.color, fontWeight: 800, fontSize: '0.85rem' }}>{STATUS_STYLES[sos.status]?.label}</span>
        <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-dim)' }}>ID {sos._id}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
        <div><strong style={{ color: '#fff' }}>{sos.userName}</strong><br />{sos.userEmail}</div>
        <div>
          {sos.contactPhone ? <a href={`tel:${sos.contactPhone}`} style={{ color: '#4ade80', fontWeight: 700 }}><Phone size={13} /> {sos.contactPhone}</a> : <span style={{ color: 'var(--text-dim)' }}>No phone given</span>}
          <br /><Users size={13} /> {sos.peopleCount || 1} person(s)
        </div>
        <div><MapPin size={13} /> {lat.toFixed(5)}, {lng.toFixed(5)}{sos.accuracy ? ` (±${Math.round(sos.accuracy)} m)` : ''}<br />{sos.nearestPlace?.name && `Near ${sos.nearestPlace.name}`}</div>
      </div>

      {sos.message && <div style={{ padding: '0.7rem 0.9rem', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#fecaca', fontSize: '0.9rem' }}>“{sos.message}”</div>}

      <LocationMap lat={lat} lng={lng} height={260} zoomDelta={0.004} />
      <a href={mapsLink(lat, lng)} target="_blank" rel="noreferrer" style={{ fontSize: '0.82rem', color: 'var(--primary-glow)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        Navigate in Google Maps <ExternalLink size={12} />
      </a>

      {actions.length > 0 && (
        <div style={{ display: 'grid', gap: '0.6rem', padding: '0.9rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} style={input}>
              <option value="">Assign responder (optional)</option>
              {sos.notifiedResponders?.map((r) => (
                <option key={r.responder} value={r.responder}>{RESPONDER_LABELS[r.type]?.label}: {r.name} ({r.distanceKm} km)</option>
              ))}
            </select>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" maxLength={300} style={input} />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {actions.map((a) => (
              <button key={a} type="button" disabled={busy} onClick={() => onStatus(a)} style={{
                padding: '0.55rem 1rem', borderRadius: 10, border: 'none', cursor: busy ? 'wait' : 'pointer', fontWeight: 700, fontSize: '0.85rem',
                background: STATUS_STYLES[a].color, color: '#0b1320'
              }}>
                Mark {a.replace('_', ' ').toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        <div>
          <h4 style={h4}>Alerted responders</h4>
          {sos.notifiedResponders?.map((r) => (
            <div key={r.responder} style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
              <span style={{ color: RESPONDER_LABELS[r.type]?.color, fontWeight: 700 }}>{RESPONDER_LABELS[r.type]?.label}</span> · {r.name} · {r.distanceKm} km
              {sos.assignedResponder?.responder === r.responder && <strong style={{ color: '#4ade80' }}> · assigned</strong>}
            </div>
          ))}
        </div>
        <div>
          <h4 style={h4}>Timeline</h4>
          {sos.timeline?.map((t, i) => (
            <div key={i} style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
              <strong style={{ color: STATUS_STYLES[t.status]?.color }}>{t.status.replace('_', ' ')}</strong>{t.note ? ` — ${t.note}` : ''}
              <span style={{ color: 'var(--text-dim)' }}> · {new Date(t.at).toLocaleTimeString()}{t.by ? ` · ${t.by}` : ''}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function alertBeep() {
  try {
    if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [0, 0.35].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch { /* audio blocked until user interacts — ignore */ }
}

const card = { background: 'var(--surface-card)', border: '1px solid var(--glass-border)', borderRadius: 16, padding: '1.25rem' };
const h4 = { margin: '0 0 0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' };
const input = { width: '100%', boxSizing: 'border-box', padding: '0.55rem 0.7rem', borderRadius: 10, border: '1px solid #334155', background: 'var(--surface-input)', color: '#f8fafc', fontSize: '0.85rem', fontFamily: 'inherit' };
const chip = (on) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.4rem 0.85rem', borderRadius: 999, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
  background: on ? 'var(--primary-azure)' : 'rgba(255,255,255,0.05)', color: on ? '#fff' : 'var(--text-secondary)',
  border: `1px solid ${on ? 'var(--primary-azure)' : 'rgba(255,255,255,0.12)'}`
});
