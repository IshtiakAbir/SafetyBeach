import { Star, MapPin } from 'lucide-react';
import PlaceImage from '../../shared/PlaceImage';
import { categoryMeta } from '../constants';

/** Photo card for a reviewable place / service. The whole card is clickable. */
export default function PlaceTile({ item, onOpen }) {
  const meta = categoryMeta(item.category);
  const r = item.rating || {};

  return (
    <button type="button" onClick={() => onOpen(item)} className="f2-tile"
      style={{
        textAlign: 'left', padding: 0, cursor: 'pointer', color: 'inherit', fontFamily: 'inherit',
        background: 'var(--surface-card)', border: '1px solid var(--glass-border)', borderRadius: 16, overflow: 'hidden',
        display: 'flex', flexDirection: 'column', transition: 'transform .15s ease, border-color .15s ease, box-shadow .15s ease'
      }}>
      <PlaceImage src={item.coverImage} alt={item.name} height={150} icon={meta.icon} color={meta.color}>
        <span style={{ position: 'absolute', top: 10, left: 10, fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.03em', color: '#fff', background: 'rgba(2,6,23,0.7)', backdropFilter: 'blur(6px)', padding: '0.25rem 0.6rem', borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <meta.icon size={12} color={meta.color} /> {item.category}
        </span>
        <span style={{ position: 'absolute', top: 10, right: 10, fontSize: '0.78rem', fontWeight: 800, color: r.count ? '#0b1220' : '#e2e8f0', background: r.count ? '#fbbf24' : 'rgba(2,6,23,0.7)', padding: '0.25rem 0.6rem', borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {r.count ? (<><Star size={12} fill="#0b1220" /> {r.average.toFixed(1)}</>) : 'New'}
        </span>
      </PlaceImage>

      <div style={{ padding: '0.85rem 1rem 1rem', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <strong style={{ color: '#fff', fontSize: '0.98rem', lineHeight: 1.3 }}>{item.name}</strong>
        {item.area && (
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={11} /> {item.area}
          </span>
        )}
        {item.shortDescription && (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginTop: 2 }}>
            {item.shortDescription}
          </span>
        )}
        <span style={{ marginTop: 'auto', paddingTop: 8, fontSize: '0.78rem', fontWeight: 700, color: r.count ? '#fde68a' : 'var(--primary-glow)' }}>
          {r.count ? `${r.count} review${r.count > 1 ? 's' : ''} · Read & rate →` : 'Be the first to review →'}
        </span>
      </div>
    </button>
  );
}
