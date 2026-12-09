import { useState } from 'react';

/**
 * Cover photo with a graceful fallback (gradient + icon) when there is no
 * image or it fails to load. `children` are rendered on top (badges, text).
 */
export default function PlaceImage({ src, alt = '', height = 160, icon: Icon, color = '#0284c7', overlay = false, radius = 0, children, style }) {
  const [failed, setFailed] = useState(false);
  const showImg = src && !failed;

  return (
    <div style={{ position: 'relative', height, overflow: 'hidden', borderRadius: radius, background: `linear-gradient(135deg, ${color}66, #0b1220 85%)`, flexShrink: 0, ...style }}>
      {showImg ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        Icon && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><Icon size={Math.min(56, height / 3)} color="rgba(255,255,255,0.55)" /></div>
      )}
      {overlay && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(2,6,23,0.05) 0%, rgba(2,6,23,0.35) 45%, rgba(2,6,23,0.92) 100%)' }} />}
      {children}
    </div>
  );
}
