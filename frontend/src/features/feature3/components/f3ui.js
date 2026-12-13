/**
 * Shared inline style tokens for Feature 3 Modules 3 & 4 panels
 * (matches the existing SafetyBeach dark coastal design system).
 */
export const panel = {
  background: 'var(--surface-card)',
  border: '1px solid var(--glass-border)',
  borderRadius: '20px',
  padding: '1.5rem',
};

export const label = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  marginBottom: '0.4rem',
};

export const input = {
  width: '100%',
  padding: '0.65rem 0.85rem',
  background: 'var(--surface-input)',
  border: '1px solid var(--glass-border)',
  borderRadius: '12px',
  color: '#fff',
  fontSize: '0.9rem',
  outline: 'none',
  fontFamily: 'var(--font-body)',
  colorScheme: 'dark',
};

export const sectionTitle = {
  margin: '0 0 1rem',
  fontSize: '1.15rem',
  fontWeight: 800,
  color: '#fff',
  fontFamily: 'var(--font-heading)',
  display: 'flex',
  alignItems: 'center',
  gap: '0.55rem',
};

export const pill = (color = '#38bdf8') => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.3rem',
  padding: '0.2rem 0.6rem',
  borderRadius: '999px',
  fontSize: '0.72rem',
  fontWeight: 700,
  color,
  background: `${color}22`,
  border: `1px solid ${color}55`,
  whiteSpace: 'nowrap',
});

export const tabButton = (active, color = '#38bdf8') => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.45rem',
  padding: '0.5rem 0.95rem',
  borderRadius: '999px',
  border: active ? `1px solid ${color}88` : '1px solid rgba(255,255,255,0.1)',
  background: active ? `${color}30` : 'rgba(255,255,255,0.04)',
  color: active ? color : 'var(--text-secondary)',
  fontSize: '0.84rem',
  fontWeight: 600,
  cursor: 'pointer',
});

export const taka = (n) => `৳${Number(n || 0).toLocaleString('en-BD')}`;

/** Today's date (YYYY-MM-DD) in Bangladesh time. */
export const todayBD = (offsetDays = 0) => {
  const d = new Date(Date.now() + 6 * 3600000 + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
};

/** A sensible default pickup time: next full hour + 1 in Bangladesh time. */
export const defaultPickupTime = () => {
  const d = new Date(Date.now() + 6 * 3600000 + 2 * 3600000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:00`;
};

export const defaultPickupDate = () => {
  const d = new Date(Date.now() + 6 * 3600000 + 2 * 3600000);
  return d.toISOString().slice(0, 10);
};

export const STATUS_COLORS = {
  pending: '#f59e0b',
  confirmed: '#10b981',
  completed: '#38bdf8',
  cancelled: '#ef4444',
  requested: '#f59e0b',
  active: '#10b981',
  expired: '#94a3b8',
  upgraded: '#a78bfa',
};
