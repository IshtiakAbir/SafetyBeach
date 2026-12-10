import { Accessibility, Navigation, TriangleAlert, ChevronRight } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { FACILITY_TYPES, ISSUES, STATUS, ago, hoursText, mapsLink } from '../constants';

/**
 * Clean facility row-card: what it is, where it is, is it working, is it open.
 * Click the card for details; "Update" opens the report form directly.
 */
export default function FacilityCard({ facility: f, onOpen, showBeach = false }) {
  const t = FACILITY_TYPES[f.type];
  const Icon = t.icon;
  const st = STATUS[f.status] || STATUS.UNKNOWN;
  const down = f.status === 'OUT_OF_SERVICE';
  const note = f.statusNote && !/^Confirmed by \d+ travellers$/.test(f.statusNote) ? f.statusNote : '';
  const pending = f.pendingReport?.status && f.pendingReport.status !== f.status;

  return (
    <article
      onClick={() => onOpen(f, false)}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(f, false); }}
      tabIndex={0}
      className="f2-fac-card"
      style={{
        cursor: 'pointer', background: 'var(--surface-card)', border: '1px solid var(--glass-border)', borderRadius: 16,
        padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.7rem', opacity: down ? 0.88 : 1,
        transition: 'border-color .15s ease, transform .15s ease'
      }}
    >
      {/* Top: icon + name + status */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <span style={{ position: 'relative', width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: `${t.color}1f`, flexShrink: 0 }}>
          <Icon size={22} color={t.color} />
          <span style={{ position: 'absolute', right: -2, bottom: -2, width: 12, height: 12, borderRadius: '50%', background: st.color, border: '2px solid #0f172a' }} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.3 }}>{f.name}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.35 }}>
            {showBeach && f.beachName ? <strong style={{ color: 'var(--text-secondary)' }}>{f.beachName} · </strong> : null}
            {f.landmark}
          </div>
        </div>
        {f.distanceKm != null && (
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
            {f.distanceKm < 1 ? `${Math.round(f.distanceKm * 1000)} m` : `${f.distanceKm} km`}
          </span>
        )}
      </div>

      {/* Status line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <StatusBadge status={f.status} />
        <span style={{
          fontSize: '0.74rem', fontWeight: 700, padding: '0.25rem 0.6rem', borderRadius: 999,
          color: f.openNow ? '#86efac' : '#cbd5e1', background: f.openNow ? 'rgba(34,197,94,0.1)' : 'rgba(148,163,184,0.12)'
        }}>
          {f.openNow ? 'Open now' : 'Closed'} · {hoursText(f).replace('Open ', '')}
        </span>
      </div>

      {/* Details: only when useful */}
      {(f.activeIssues?.length > 0 || note) && f.status !== 'AVAILABLE' && (
        <div style={{ fontSize: '0.8rem', color: '#fecaca', lineHeight: 1.4 }}>
          {f.activeIssues?.map((i) => ISSUES[i] || i).join(' · ')}{f.activeIssues?.length && note ? ' — ' : ''}{note && <span style={{ color: 'var(--text-secondary)' }}>{note}</span>}
        </div>
      )}
      {pending && (
        <div style={{ fontSize: '0.78rem', color: '#fcd34d', display: 'flex', alignItems: 'center', gap: 6 }}>
          <TriangleAlert size={13} /> {f.pendingReport.count} {f.pendingReport.count > 1 ? 'travellers say' : 'traveller says'} “{STATUS[f.pendingReport.status]?.label}” — not confirmed yet
        </div>
      )}

      {/* Footer */}
      <div style={{ marginTop: 'auto', paddingTop: '0.6rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0, fontSize: '0.73rem', color: f.isStale ? '#fca5a5' : 'var(--text-dim)', lineHeight: 1.4 }}>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>{f.fee ? `৳${f.fee}` : 'Free'}</span>
          {f.wheelchairAccessible && <span style={{ color: '#7dd3fc' }}> · <Accessibility size={11} /></span>}
          {' · '}{ago(f.minutesSinceUpdate)} · {f.statusSource === 'STAFF' ? 'staff' : f.statusSource === 'TRAVELLERS' ? 'travellers' : 'system'}
        </div>
        <a href={mapsLink(f)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label={`Directions to ${f.name}`} title="Directions"
          style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 10, border: '1px solid rgba(255,255,255,0.14)', color: 'var(--text-secondary)' }}>
          <Navigation size={15} />
        </a>
        <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(f, true); }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0.45rem 0.8rem', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.8rem', fontFamily: 'inherit', background: '#0284c7', color: '#fff' }}>
          Update <ChevronRight size={14} />
        </button>
      </div>
    </article>
  );
}
