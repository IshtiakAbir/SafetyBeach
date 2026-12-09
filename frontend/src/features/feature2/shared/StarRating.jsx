import { useState } from 'react';
import { Star } from 'lucide-react';

const GOLD = '#fbbf24';
const EMPTY = 'rgba(255,255,255,0.18)';

/** Read-only stars, supports halves (e.g. 4.3 → 4 full + partial). */
export function Stars({ value = 0, size = 16 }) {
  return (
    <span style={{ display: 'inline-flex', gap: 2, verticalAlign: 'middle' }} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} style={{ position: 'relative', width: size, height: size, display: 'inline-block' }}>
            <Star size={size} color={EMPTY} fill={EMPTY} style={{ position: 'absolute', inset: 0 }} />
            {fill > 0 && (
              <span style={{ position: 'absolute', inset: 0, width: `${fill * 100}%`, overflow: 'hidden' }}>
                <Star size={size} color={GOLD} fill={GOLD} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Compact "★ 4.3 (12)" badge; shows "No reviews yet" when count is 0. */
export function RatingBadge({ rating, size = 14 }) {
  if (!rating || !rating.count) {
    return <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>No reviews yet</span>;
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: '#e2e8f0' }}>
      <Stars value={rating.average} size={size} />
      <strong>{rating.average.toFixed(1)}</strong>
      <span style={{ color: 'var(--text-muted)' }}>({rating.count})</span>
    </span>
  );
}

const LABELS = ['', 'Terrible', 'Poor', 'Average', 'Very good', 'Excellent'];

/** Clickable 1–5 star input with hover preview and keyboard support. */
export function StarInput({ value = 0, onChange, size = 30, label = 'Rating', showLabel = true }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div role="radiogroup" aria-label={label} style={{ display: 'inline-flex', gap: 2 }} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} star${i > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(i)}
            onClick={() => onChange(i)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(Math.min(5, (value || 0) + 1)); }
              if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(Math.max(1, (value || 0) - 1)); }
            }}
            style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', lineHeight: 0 }}
          >
            <Star size={size} color={i <= shown ? GOLD : EMPTY} fill={i <= shown ? GOLD : 'transparent'} />
          </button>
        ))}
      </div>
      {showLabel && <span style={{ fontSize: '0.85rem', color: shown ? '#fde68a' : 'var(--text-dim)', minWidth: 70 }}>{LABELS[shown] || 'Tap to rate'}</span>}
    </div>
  );
}
