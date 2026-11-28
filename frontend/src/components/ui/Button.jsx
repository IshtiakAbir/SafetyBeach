import React from 'react';

/**
 * Reusable Button Component
 * Variants: primary, secondary, danger, ghost, outline
 * Sizes: sm, md, lg
 */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  onClick,
  className = '',
  icon: Icon,
  ...props
}) => {
  const baseStyles = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontWeight: '600',
    borderRadius: 'var(--radius-md)',
    transition: 'var(--transition-smooth)',
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.65 : 1,
    border: 'none',
    outline: 'none',
    fontFamily: 'var(--font-body)',
    textDecoration: 'none'
  };

  const sizes = {
    sm: { padding: '0.4rem 0.85rem', fontSize: '0.85rem' },
    md: { padding: '0.65rem 1.25rem', fontSize: '0.95rem' },
    lg: { padding: '0.85rem 1.75rem', fontSize: '1.05rem' }
  };

  const variants = {
    primary: {
      background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
      color: '#ffffff',
      boxShadow: '0 4px 14px rgba(6, 182, 212, 0.3)'
    },
    secondary: {
      background: 'rgba(36, 58, 86, 0.8)',
      color: '#f8fafc',
      border: '1px solid var(--glass-border)'
    },
    outline: {
      background: 'transparent',
      color: 'var(--primary-glow)',
      border: '1px solid var(--primary-glow)'
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)'
    },
    danger: {
      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      color: '#ffffff',
      boxShadow: '0 4px 14px rgba(239, 68, 68, 0.3)'
    }
  };

  const combinedStyles = {
    ...baseStyles,
    ...sizes[size],
    ...variants[variant]
  };

  return (
    <button
      type={type}
      style={combinedStyles}
      disabled={disabled || loading}
      onClick={onClick}
      className={`btn-${variant} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          style={{
            display: 'inline-block',
            width: '16px',
            height: '16px',
            border: '2px solid rgba(255,255,255,0.3)',
            borderTopColor: '#ffffff',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite'
          }}
        />
      ) : Icon ? (
        <Icon size={18} />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
