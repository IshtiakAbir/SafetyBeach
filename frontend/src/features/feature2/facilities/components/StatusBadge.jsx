import { STATUS } from '../constants';

/** Coloured status pill: Available / Limited / Out of service / Unknown. */
export default function StatusBadge({ status, size = 'md' }) {
  const s = STATUS[status] || STATUS.UNKNOWN;
  const Icon = s.icon;
  const small = size === 'sm';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
      padding: small ? '0.15rem 0.5rem' : '0.25rem 0.7rem', borderRadius: 999,
      background: s.bg, color: s.color, border: `1px solid ${s.color}55`,
      fontSize: small ? '0.7rem' : '0.78rem', fontWeight: 800
    }}>
      <Icon size={small ? 12 : 14} /> {s.label}
    </span>
  );
}
