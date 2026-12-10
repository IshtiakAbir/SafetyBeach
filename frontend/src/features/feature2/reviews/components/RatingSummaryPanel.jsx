import { Stars } from '../../shared/StarRating';
import { ASPECTS } from '../constants';

/** Big average + 5→1 distribution bars (clickable filter) + aspect averages. */
export default function RatingSummaryPanel({ summary, activeStar, onStarFilter, compact = false }) {
  const count = summary?.count || 0;
  const dist = summary?.distribution || {};
  const aspects = summary?.aspects || {};

  return (
    <div style={{ display: 'grid', gridTemplateColumns: compact ? '1fr' : 'minmax(120px, 160px) 1fr', gap: compact ? '0.9rem' : '1.25rem', alignItems: 'center' }} className="f2-summary-grid">
      {!compact && <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', fontWeight: 900, color: '#fff', lineHeight: 1, fontFamily: 'var(--font-heading)' }}>
          {count ? summary.average.toFixed(1) : '–'}
        </div>
        <div style={{ margin: '0.35rem 0' }}><Stars value={summary?.average || 0} size={18} /></div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{count} review{count === 1 ? '' : 's'}</div>
      </div>}

      <div style={{ display: 'grid', gap: 5 }}>
        {[5, 4, 3, 2, 1].map((s) => {
          const n = dist[s] || 0;
          const pct = count ? (n / count) * 100 : 0;
          const on = activeStar === s;
          return (
            <button key={s} type="button" disabled={!n && !on} onClick={() => onStarFilter(on ? null : s)}
              aria-pressed={on} title={on ? 'Show all ratings' : `Show only ${s}-star reviews`}
              style={{ display: 'grid', gridTemplateColumns: '28px 1fr 32px', gap: 8, alignItems: 'center', background: on ? 'rgba(251,191,36,0.1)' : 'none', border: 'none', borderRadius: 6, padding: '2px 4px', cursor: n || on ? 'pointer' : 'default', color: 'inherit', fontFamily: 'inherit' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'right' }}>{s}★</span>
              <span style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: `${pct}%`, background: '#fbbf24', borderRadius: 99, transition: 'width .3s' }} />
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'left' }}>{n}</span>
            </button>
          );
        })}
      </div>

      {Object.keys(aspects).length > 0 && (
        <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: compact ? '1fr 1fr' : 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.5rem' }}>
          {ASPECTS.filter((a) => aspects[a.key] != null).map((a) => (
            <div key={a.key} style={{ padding: '0.5rem 0.7rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{a.label}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <strong style={{ color: '#fff' }}>{aspects[a.key].toFixed(1)}</strong>
                <Stars value={aspects[a.key]} size={11} />
              </div>
            </div>
          ))}
        </div>
      )}
      <style>{`@media (max-width: 520px) { .f2-summary-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
