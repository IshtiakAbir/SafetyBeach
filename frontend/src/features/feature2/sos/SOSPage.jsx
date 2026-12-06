import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Phone, LocateFixed, Crosshair, History } from 'lucide-react';
import { useAuth } from '../../../auth/AuthContext';
import sosApi from './sosApi';
import useLiveLocation from './useLiveLocation';
import SOSButton from './components/SOSButton';
import LocationMap from './components/LocationMap';
import NearbyResponders from './components/NearbyResponders';
import ActiveSOSPanel from './components/ActiveSOSPanel';
import {
  EMERGENCY_TYPES, STATUS_STYLES, ACTIVE_STATUSES, TEST_LOCATIONS, NATIONAL_EMERGENCY_NUMBER,
  emergencyLabel, timeAgo, distanceMeters
} from './constants';

const STATUS_POLL_MS = 10000;   // check for responder updates
const SHARE_MIN_MS = 10000;      // don't send location more often than this…
const SHARE_MIN_MOVE_M = 15;     // …unless moved this far
const SHARE_HEARTBEAT_MS = 30000; // always re-send at least this often

/**
 * Emergency SOS & Location Sharing — traveller view.
 */
export default function SOSPage() {
  const { user } = useAuth();
  const { position, error: locError, status: locStatus, setManual, switchToGps } = useLiveLocation();

  const [activeSOS, setActiveSOS] = useState(null);
  const [history, setHistory] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);

  const [emergencyType, setEmergencyType] = useState('DROWNING');
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [peopleCount, setPeopleCount] = useState(1);

  const [responders, setResponders] = useState([]);
  const [respLoading, setRespLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'success'|'error'|'info', text }

  const [showManual, setShowManual] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');

  const [lastSharedAt, setLastSharedAt] = useState(null);
  const [shareError, setShareError] = useState('');
  const lastShared = useRef(null); // { lat, lng, at }
  const activeRef = useRef(null);
  useEffect(() => { activeRef.current = activeSOS; }, [activeSOS]);

  /* ── Load active SOS + history ── */
  const refresh = useCallback(async () => {
    try {
      const [a, h] = await Promise.all([sosApi.getActive(), sosApi.getHistory()]);
      // Responder closed it while we were watching
      const prev = activeRef.current;
      if (prev && !a.data) {
        const closed = h.data?.find((s) => s._id === prev._id);
        if (closed && closed.status !== 'CANCELLED') {
          setNotice({ type: 'success', text: `Your SOS was marked ${closed.status.toLowerCase()} by a responder. Stay safe!` });
        }
      }
      activeRef.current = a.data;
      setActiveSOS(a.data);
      setHistory(h.data || []);
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Poll for status changes while an SOS is active
  useEffect(() => {
    if (!activeSOS) return undefined;
    const t = setInterval(refresh, STATUS_POLL_MS);
    return () => clearInterval(t);
  }, [activeSOS?._id, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Nearby responders preview (before sending) ── */
  const lastLookup = useRef(null);
  useEffect(() => {
    if (!position || activeSOS) return;
    // Re-query only when moved > 300 m
    if (lastLookup.current && distanceMeters(lastLookup.current, position) < 300) return;
    lastLookup.current = { lat: position.lat, lng: position.lng };
    setRespLoading(true);
    sosApi.nearbyResponders({ lat: position.lat, lng: position.lng })
      .then((r) => setResponders(r.data || []))
      .catch(() => setResponders([]))
      .finally(() => setRespLoading(false));
  }, [position, activeSOS]);

  /* ── Live location sharing while SOS is active ── */
  const shareLocation = useCallback(async (force = false) => {
    if (!activeSOS || !position) return;
    const prev = lastShared.current;
    const now = Date.now();
    if (!force && prev) {
      const moved = distanceMeters(prev, position);
      const elapsed = now - prev.at;
      if (elapsed < SHARE_MIN_MS && moved < SHARE_MIN_MOVE_M) return;
      if (moved < SHARE_MIN_MOVE_M && elapsed < SHARE_HEARTBEAT_MS) return;
    }
    lastShared.current = { lat: position.lat, lng: position.lng, at: now };
    try {
      await sosApi.updateLocation(activeSOS._id, position);
      setLastSharedAt(new Date());
      setShareError('');
    } catch (e) {
      setShareError(`Location update failed: ${e.message}. Retrying…`);
      lastShared.current = prev; // retry on next tick
      if (e.status === 404) refresh(); // SOS was closed
    }
  }, [activeSOS, position, refresh]);

  useEffect(() => { shareLocation(); }, [shareLocation]);
  useEffect(() => {
    if (!activeSOS) return undefined;
    const t = setInterval(() => shareLocation(), SHARE_HEARTBEAT_MS);
    return () => clearInterval(t);
  }, [activeSOS, shareLocation]);

  /* ── Actions ── */
  const sendSOS = async () => {
    if (!position) {
      setNotice({ type: 'error', text: 'We need your location to send an SOS. Allow location access or set it manually.' });
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      const res = await sosApi.send({
        lat: position.lat, lng: position.lng, accuracy: position.accuracy ?? undefined,
        emergencyType, message: message.trim() || undefined, contactPhone: phone.trim() || undefined, peopleCount
      });
      lastShared.current = { lat: position.lat, lng: position.lng, at: Date.now() };
      setLastSharedAt(new Date());
      setActiveSOS(res.data);
      setNotice({ type: 'success', text: res.message });
      refresh();
    } catch (e) {
      if (e.status === 409 && e.data?.data) {
        setActiveSOS(e.data.data);
        setNotice({ type: 'info', text: e.message });
      } else {
        setNotice({ type: 'error', text: `${e.message} — if you are in danger, call ${NATIONAL_EMERGENCY_NUMBER} now.` });
      }
    } finally {
      setSending(false);
    }
  };

  const cancelSOS = async () => {
    if (!activeSOS) return;
    setCancelling(true);
    try {
      const res = await sosApi.cancel(activeSOS._id);
      setActiveSOS(null);
      lastShared.current = null;
      setLastSharedAt(null);
      setNotice({ type: 'success', text: res.message });
      refresh();
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setCancelling(false);
    }
  };

  const applyManual = (lat, lng) => {
    const la = Number(lat);
    const ln = Number(lng);
    if (!Number.isFinite(la) || !Number.isFinite(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) {
      setNotice({ type: 'error', text: 'Enter a valid latitude (-90..90) and longitude (-180..180).' });
      return;
    }
    lastLookup.current = null;
    setManual({ lat: la, lng: ln });
  };

  /* ── Render ── */
  if (initialLoading) {
    return <p style={{ color: 'var(--text-muted)', padding: '2rem 0' }}>Loading emergency services…</p>;
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      {notice && (
        <div role="status" style={{
          padding: '0.85rem 1.1rem', borderRadius: 12, fontSize: '0.92rem',
          background: notice.type === 'error' ? 'var(--status-danger-bg)' : notice.type === 'info' ? 'var(--status-info-bg)' : 'var(--status-success-bg)',
          color: notice.type === 'error' ? '#fecaca' : notice.type === 'info' ? '#bae6fd' : '#bbf7d0',
          border: `1px solid ${notice.type === 'error' ? 'rgba(239,68,68,.4)' : notice.type === 'info' ? 'rgba(56,189,248,.4)' : 'rgba(16,185,129,.4)'}`,
          display: 'flex', justifyContent: 'space-between', gap: 12
        }}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}>×</button>
        </div>
      )}

      {activeSOS ? (
        <ActiveSOSPanel
          sos={activeSOS}
          position={position}
          lastSharedAt={lastSharedAt}
          shareError={shareError || (locStatus === 'denied' ? 'Location permission denied — responders only see your last shared position.' : '')}
          onCancel={cancelSOS}
          cancelling={cancelling}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
          {/* Left: SOS form */}
          <div style={{ ...card, display: 'grid', gap: '1.25rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>Emergency SOS</h2>
              <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Sends your live location to the nearest lifeguards, tourist police and emergency services.
              </p>
            </div>

            <div>
              <label style={lbl}>What's happening?</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.5rem' }}>
                {EMERGENCY_TYPES.map(({ value, label, icon: Icon }) => {
                  const on = emergencyType === value;
                  return (
                    <button key={value} type="button" onClick={() => setEmergencyType(value)} aria-pressed={on} style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '0.6rem 0.7rem', borderRadius: 10, cursor: 'pointer',
                      background: on ? 'rgba(239,68,68,0.18)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${on ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.08)'}`,
                      color: on ? '#fecaca' : 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textAlign: 'left'
                    }}>
                      <Icon size={16} style={{ flexShrink: 0 }} /> {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '0.75rem' }}>
              <div>
                <label style={lbl} htmlFor="sos-phone">Contact phone (optional)</label>
                <input id="sos-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+8801…" style={input} />
              </div>
              <div>
                <label style={lbl} htmlFor="sos-people">People</label>
                <input id="sos-people" type="number" min={1} max={50} value={peopleCount} onChange={(e) => setPeopleCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} style={input} />
              </div>
            </div>

            <div>
              <label style={lbl} htmlFor="sos-msg">Short message (optional)</label>
              <textarea id="sos-msg" rows={2} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Child swept out near the red flag, wearing yellow shirt" style={{ ...input, resize: 'vertical' }} />
            </div>

            <SOSButton onTrigger={sendSOS} sending={sending} disabled={!position} />
            <p style={{ textAlign: 'center', margin: '-0.4rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {position ? `Signed in as ${user?.name}. Hold the button for 2 seconds.` : 'Waiting for your location before SOS can be sent…'}
            </p>
            <a href={`tel:${NATIONAL_EMERGENCY_NUMBER}`} style={{ textAlign: 'center', color: '#fca5a5', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none' }}>
              <Phone size={14} /> Life-threatening? Call {NATIONAL_EMERGENCY_NUMBER} (National Emergency) too
            </a>
          </div>

          {/* Right: location + responders */}
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <div style={card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <MapPin size={18} color="var(--primary-glow)" />
                <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>Your location</h3>
                <span style={{ marginLeft: 'auto', fontSize: '0.75rem', fontWeight: 700, color: locStatus === 'tracking' ? '#4ade80' : locStatus === 'manual' ? '#fbbf24' : '#94a3b8' }}>
                  {{ tracking: '● Live GPS', manual: '● Manual location', locating: 'Locating…', denied: 'Permission denied', unsupported: 'Not supported', idle: '' }[locStatus]}
                </span>
              </div>
              <LocationMap lat={position?.lat} lng={position?.lng} />
              {position && (
                <p style={{ margin: '0.55rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {position.lat.toFixed(5)}, {position.lng.toFixed(5)}{position.accuracy ? ` · accuracy ±${Math.round(position.accuracy)} m` : ''}
                </p>
              )}
              {locError && <p style={{ margin: '0.55rem 0 0', fontSize: '0.82rem', color: '#fca5a5' }}>{locError}</p>}

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                {locStatus === 'manual' && (
                  <button type="button" onClick={() => { lastLookup.current = null; switchToGps(); }} style={smallBtn}><LocateFixed size={14} /> Use live GPS</button>
                )}
                <button type="button" onClick={() => setShowManual((s) => !s)} style={smallBtn}><Crosshair size={14} /> {showManual ? 'Hide' : 'Set location manually'}</button>
              </div>

              {showManual && (
                <div style={{ marginTop: '0.75rem', display: 'grid', gap: '0.5rem' }}>
                  <select defaultValue="" onChange={(e) => { const t = TEST_LOCATIONS[e.target.value]; if (t) { setManualLat(t.lat); setManualLng(t.lng); applyManual(t.lat, t.lng); } }} style={input}>
                    <option value="" disabled>Pick a beach…</option>
                    {TEST_LOCATIONS.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
                  </select>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.5rem' }}>
                    <input placeholder="Latitude" value={manualLat} onChange={(e) => setManualLat(e.target.value)} style={input} />
                    <input placeholder="Longitude" value={manualLng} onChange={(e) => setManualLng(e.target.value)} style={input} />
                    <button type="button" onClick={() => applyManual(manualLat, manualLng)} style={smallBtn}>Set</button>
                  </div>
                </div>
              )}
            </div>

            <div style={card}>
              <NearbyResponders responders={responders} loading={respLoading} title="Nearest help (25 km)" />
            </div>
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.75rem' }}>
            <History size={18} color="var(--text-muted)" />
            <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>My SOS history</h3>
          </div>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {history.map((s) => {
              const st = STATUS_STYLES[s.status];
              return (
                <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', padding: '0.6rem 0.8rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', fontSize: '0.85rem' }}>
                  <span style={{ color: st?.color, fontWeight: 800, minWidth: 100 }}>{s.status.replace('_', ' ')}</span>
                  <span style={{ color: '#e2e8f0' }}>{emergencyLabel(s.emergencyType)}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{s.nearestPlace?.name}</span>
                  <span style={{ marginLeft: 'auto', color: 'var(--text-dim)' }}>{new Date(s.createdAt).toLocaleString()}{ACTIVE_STATUSES.includes(s.status) ? '' : ` · ${timeAgo(s.updatedAt)}`}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const card = { background: 'var(--surface-card)', border: '1px solid var(--glass-border)', borderRadius: 16, padding: '1.25rem' };
const lbl = { display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' };
const input = { width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: 10, border: '1px solid #334155', background: 'var(--surface-input)', color: '#f8fafc', fontSize: '0.9rem', fontFamily: 'inherit' };
const smallBtn = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.45rem 0.8rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' };
