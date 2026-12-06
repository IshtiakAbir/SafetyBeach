import { Phone } from 'lucide-react';
import { RESPONDER_LABELS } from '../constants';

/** List of the nearest lifeguards / police / ambulances with tap-to-call. */
export default function NearbyResponders({ responders = [], loading, title = 'Nearby responders', compact = false }) {
  return (
    <div>
      <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', color: '#fff' }}>{title}</h3>
      {loading && <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>Searching nearby…</p>}
      {!loading && responders.length === 0 && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
          No responder posts found within 25 km. Your SOS will still alert the nearest available service — and you can always call 999.
        </p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {responders.slice(0, compact ? 4 : 8).map((r) => {
          const meta = RESPONDER_LABELS[r.type] || { label: r.type, color: '#94a3b8' };
          return (
            <div key={r._id || r.responder || r.name} style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.8rem',
              background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10
            }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: meta.color, background: `${meta.color}1f`, padding: '0.2rem 0.5rem', borderRadius: 999, flexShrink: 0 }}>
                {meta.label}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.88rem', color: '#e2e8f0', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</div>
                {r.distanceKm != null && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.distanceKm < 1 ? `${Math.round(r.distanceKm * 1000)} m` : `${r.distanceKm} km`} away</div>}
              </div>
              {r.phone && (
                <a href={`tel:${r.phone}`} title={`Call ${r.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#4ade80', textDecoration: 'none', fontSize: '0.8rem', fontWeight: 700, flexShrink: 0 }}>
                  <Phone size={14} /> {r.phone}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
