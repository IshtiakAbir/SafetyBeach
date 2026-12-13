import React, { useEffect } from 'react';
import { CheckCircle2, X, Undo2 } from 'lucide-react';
import { taka } from './f3ui';

/**
 * Fixed pop-up receipt shown after a successful payment or refund.
 * Also fires a desktop notification if the browser permission was granted.
 */
export const showDesktopNotification = (title, body) => {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      // eslint-disable-next-line no-new
      new Notification(title, { body });
    }
  } catch {
    /* notifications not supported — the in-app pop-up still shows */
  }
};

const BRAND = { bkash: '#e2136e', nagad: '#f97316', card: '#38bdf8' };

export default function PaymentNotification({ notice, onClose }) {
  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(onClose, 12000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice]);

  if (!notice) return null;
  const isRefund = notice.type === 'refund';
  const color = isRefund ? '#10b981' : BRAND[notice.method] || '#10b981';
  const Icon = isRefund ? Undo2 : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: '1.25rem',
        right: '1.25rem',
        zIndex: 1000,
        width: 'min(380px, calc(100vw - 2.5rem))',
        background: '#0f1d2e',
        border: `1px solid ${color}88`,
        borderLeft: `5px solid ${color}`,
        borderRadius: '16px',
        padding: '1rem 1.1rem',
        boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
        animation: 'fadeIn 0.25s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', color, fontWeight: 800, fontSize: '1rem' }}>
          <Icon size={22} /> {notice.title}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X size={18} />
        </button>
      </div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff', margin: '0.4rem 0 0.5rem' }}>{taka(notice.amount)}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.25rem 0.75rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        {notice.rows.map(([k, v]) => (
          <React.Fragment key={k}>
            <span style={{ color: 'var(--text-muted)' }}>{k}</span>
            <span style={{ color: '#fff', fontFamily: k.includes('ID') ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>{v}</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
