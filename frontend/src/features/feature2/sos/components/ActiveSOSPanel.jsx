import { useState } from 'react';
import { Radio, Phone, XCircle, MapPin, CheckCircle2 } from 'lucide-react';
import LocationMap from './LocationMap';
import NearbyResponders from './NearbyResponders';
import { STATUS_STYLES, emergencyLabel, mapsLink, timeAgo, NATIONAL_EMERGENCY_NUMBER } from '../constants';

/**
 * Shown while the traveller has an active SOS: status, live-sharing indicator,
 * map, alerted responders, timeline and a cancel ("I'm safe") action.
 */
export default function ActiveSOSPanel({ sos, position, lastSharedAt, shareError, onCancel, cancelling }) {
  const [confirming, setConfirming] = useState(false);
  const st = STATUS_STYLES[sos.status] || { label: sos.status, color: '#94a3b8' };
  const [lng, lat] = sos.location.coordinates;
  const showLat = position?.lat ?? lat;
  const showLng = position?.lng ?? lng;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Status banner */}
      <div style={{
        padding: '1.25rem 1.5rem', borderRadius: 16,
        background: `linear-gradient(135deg, ${st.color}26, rgba(239,68,68,0.12))`,
        border: `1px solid ${st.color}66`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ width: 12, height: 12, borderRadius: '50%', background: st.color, boxShadow: `0 0 0 6px ${st.color}33`, animation: 'sosBlink 1.4s infinite' }} />
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>SOS active — {st.label}</h2>
          <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Raised {timeAgo(sos.createdAt)}</span>
        </div>
        <p style={{ margin: '0.6rem 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          <strong>{emergencyLabel(sos.emergencyType)}</strong>
          {sos.nearestPlace?.name && <> · near {sos.nearestPlace.name}</>}
          {sos.message && <> · “{sos.message}”</>}
        </p>
        {sos.assignedResponder?.name && (
          <p style={{ margin: '0.6rem 0 0', color: '#bbf7d0', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={16} /> Assigned: <strong>{sos.assignedResponder.name}</strong>
            {sos.assignedResponder.phone && <a href={`tel:${sos.assignedResponder.phone}`} style={{ color: '#4ade80' }}>{sos.assignedResponder.phone}</a>}
          </p>
        )}
        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          <a href={`tel:${NATIONAL_EMERGENCY_NUMBER}`} style={btn('#dc2626')}><Phone size={16} /> Call {NATIONAL_EMERGENCY_NUMBER}</a>
          {!confirming ? (
            <button type="button" onClick={() => setConfirming(true)} style={btn('rgba(255,255,255,0.08)', true)}>
              <XCircle size={16} /> I'm safe — cancel SOS
            </button>
          ) : (
            <>
              <button type="button" disabled={cancelling} onClick={onCancel} style={btn('#16a34a')}>
                {cancelling ? 'Cancelling…' : 'Yes, cancel my SOS'}
              </button>
              <button type="button" onClick={() => setConfirming(false)} style={btn('rgba(255,255,255,0.08)', true)}>Keep it active</button>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        {/* Live location */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.75rem' }}>
            <Radio size={18} color="#4ade80" />
            <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>Sharing live location</h3>
          </div>
          <LocationMap lat={showLat} lng={showLng} height={230} />
          <div style={{ marginTop: '0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <span><MapPin size={12} /> {showLat.toFixed(5)}, {showLng.toFixed(5)}{position?.accuracy ? ` (±${Math.round(position.accuracy)} m)` : ''}</span>
            <span>{lastSharedAt ? `Last shared ${timeAgo(lastSharedAt)}` : 'Sharing…'}</span>
          </div>
          {shareError && <p style={{ color: '#fca5a5', fontSize: '0.8rem', margin: '0.4rem 0 0' }}>{shareError}</p>}
          <a href={mapsLink(showLat, showLng)} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--primary-glow)' }}>
            Open in Google Maps ↗
          </a>
        </div>

        {/* Responders + timeline */}
        <div style={{ ...card, display: 'grid', gap: '1.25rem', alignContent: 'start' }}>
          <NearbyResponders responders={sos.notifiedResponders} title={`Responders alerted (${sos.notifiedResponders?.length || 0})`} compact />
          <div>
            <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem', color: '#fff' }}>Timeline</h3>
            <ol style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '0.45rem' }}>
              {sos.timeline?.map((t, i) => (
                <li key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: STATUS_STYLES[t.status]?.color }}>{t.status.replace('_', ' ')}</strong>
                  {t.note && <> — {t.note}</>}
                  <span style={{ color: 'var(--text-dim)' }}> · {timeAgo(t.at)}{t.by ? ` · ${t.by}` : ''}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      <style>{`@keyframes sosBlink { 0%,100% { opacity: 1 } 50% { opacity: .35 } }`}</style>
    </div>
  );
}

const card = { background: 'var(--surface-card)', border: '1px solid var(--glass-border)', borderRadius: 16, padding: '1.25rem' };
const btn = (bg, outline = false) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.6rem 1.1rem', borderRadius: 10,
  background: bg, color: '#fff', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', cursor: 'pointer',
  border: outline ? '1px solid rgba(255,255,255,0.18)' : 'none'
});
