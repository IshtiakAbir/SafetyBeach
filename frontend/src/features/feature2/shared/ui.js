/** Shared inline styles for the Feature 2 pages (matches the SOS pages). */
export const card = { background: 'var(--surface-card)', border: '1px solid var(--glass-border)', borderRadius: 16, padding: '1.25rem' };
export const label = { display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' };
export const input = { width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: 10, border: '1px solid #334155', background: 'var(--surface-input)', color: '#f8fafc', fontSize: '0.9rem', fontFamily: 'inherit' };
export const chip = (on, color = 'var(--primary-azure)') => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.4rem 0.85rem', borderRadius: 999, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
  background: on ? color : 'rgba(255,255,255,0.05)', color: on ? '#fff' : 'var(--text-secondary)',
  border: `1px solid ${on ? color : 'rgba(255,255,255,0.12)'}`, whiteSpace: 'nowrap'
});
export const button = (bg = 'var(--primary-azure)', outline = false) => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.55rem 1rem', borderRadius: 10,
  background: bg, color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'none',
  border: outline ? '1px solid rgba(255,255,255,0.18)' : 'none', fontFamily: 'inherit'
});
export const h2 = { margin: 0, fontSize: '1.35rem', color: '#fff', fontFamily: 'var(--font-heading)' };
export const h3 = { margin: 0, fontSize: '1rem', color: '#fff' };
export const muted = { color: 'var(--text-muted)', fontSize: '0.88rem' };

export const formatPrice = (p) => {
  if (!p || (!p.min && !p.max)) return 'Free';
  const f = (n) => `৳${Number(n).toLocaleString('en-IN')}`;
  return p.min === p.max || !p.max ? f(p.min) : `${f(p.min)}–${f(p.max)}`;
};
export const formatDuration = (m) => {
  if (!m) return '';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};
export const formatKm = (km) => (km == null ? '' : km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);
