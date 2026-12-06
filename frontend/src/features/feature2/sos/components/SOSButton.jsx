import { useEffect, useRef, useState } from 'react';

const HOLD_MS = 2000;

/**
 * Big round SOS button. The user must press and HOLD for 2 seconds —
 * prevents accidental triggers in a pocket or by a child. Works with
 * mouse, touch and keyboard (hold Space / Enter).
 */
export default function SOSButton({ onTrigger, disabled, sending }) {
  const [progress, setProgress] = useState(0);
  const start = useRef(null);
  const raf = useRef(null);
  const fired = useRef(false);

  const tick = () => {
    const p = Math.min((Date.now() - start.current) / HOLD_MS, 1);
    setProgress(p);
    if (p >= 1) {
      if (!fired.current) {
        fired.current = true;
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        onTrigger();
      }
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };

  const begin = (e) => {
    if (disabled || sending) return;
    if (e?.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return;
    if (e?.type === 'keydown' && e.repeat) return;
    e?.preventDefault?.();
    fired.current = false;
    start.current = Date.now();
    raf.current = requestAnimationFrame(tick);
  };

  const end = () => {
    cancelAnimationFrame(raf.current);
    setProgress(0);
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const size = 210;
  const r = size / 2 - 8;
  const circ = 2 * Math.PI * r;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.9rem' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(239,68,68,0.2)" strokeWidth="8" fill="none" />
          <circle
            cx={size / 2} cy={size / 2} r={r}
            stroke="#fecaca" strokeWidth="8" fill="none" strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - progress)}
          />
        </svg>
        <button
          type="button"
          aria-label="Hold for 2 seconds to send an emergency SOS"
          disabled={disabled || sending}
          onMouseDown={begin} onMouseUp={end} onMouseLeave={end}
          onTouchStart={begin} onTouchEnd={end} onTouchCancel={end}
          onKeyDown={begin} onKeyUp={end}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'absolute', inset: 18, borderRadius: '50%', border: 'none',
            background: disabled ? 'linear-gradient(145deg,#475569,#334155)' : 'radial-gradient(circle at 35% 30%, #f87171, #dc2626 55%, #991b1b)',
            color: '#fff', cursor: disabled || sending ? 'not-allowed' : 'pointer',
            boxShadow: disabled ? 'none' : `0 0 ${20 + progress * 50}px rgba(239,68,68,${0.45 + progress * 0.4})`,
            transform: `scale(${1 - progress * 0.05})`,
            userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none',
            animation: !disabled && !sending && progress === 0 ? 'sosPulse 2s ease-in-out infinite' : 'none',
            fontFamily: 'var(--font-heading)'
          }}
        >
          <div style={{ fontSize: '3rem', fontWeight: 900, letterSpacing: '0.08em', lineHeight: 1 }}>{sending ? '…' : 'SOS'}</div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, opacity: 0.85, marginTop: 6 }}>
            {sending ? 'Sending' : progress > 0 ? 'Keep holding' : 'Press & hold'}
          </div>
        </button>
      </div>
      <style>{`@keyframes sosPulse { 0%,100% { box-shadow: 0 0 20px rgba(239,68,68,.45) } 50% { box-shadow: 0 0 45px rgba(239,68,68,.8) } }`}</style>
    </div>
  );
}
