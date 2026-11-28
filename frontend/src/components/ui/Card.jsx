import React from 'react';

/**
 * Reusable Card Component with Glassmorphism Theme
 */
export const Card = ({
  children,
  className = '',
  title,
  subtitle,
  icon: Icon,
  badge,
  badgeType = 'info',
  style = {},
  onClick
}) => {
  return (
    <div
      onClick={onClick}
      className={`card ${className}`}
      style={{
        background: 'var(--surface-card)',
        backdropFilter: 'blur(12px)',
        border: '1px solid var(--glass-border)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem',
        boxShadow: 'var(--shadow-md)',
        transition: 'var(--transition-smooth)',
        ...style
      }}
    >
      {(title || Icon || badge) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginBottom: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {Icon && (
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(2, 132, 199, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--primary-glow)'
                }}
              >
                <Icon size={22} />
              </div>
            )}
            <div>
              {title && <h3 style={{ fontSize: '1.15rem', color: 'var(--text-main)', margin: 0 }}>{title}</h3>}
              {subtitle && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, marginTop: '2px' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {badge && <span className={`badge badge-${badgeType}`}>{badge}</span>}
        </div>
      )}
      {children}
    </div>
  );
};

export default Card;
