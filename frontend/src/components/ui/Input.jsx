import React from 'react';

/**
 * Reusable Form Input Component with built-in validation error styling
 */
export const Input = ({
  label,
  id,
  name,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  error,
  required = false,
  disabled = false,
  icon: Icon,
  helperText,
  ...props
}) => {
  const inputId = id || name;

  return (
    <div style={{ marginBottom: '1.25rem', width: '100%' }}>
      {label && (
        <label
          htmlFor={inputId}
          style={{
            display: 'block',
            fontSize: '0.875rem',
            fontWeight: '600',
            color: 'var(--text-secondary)',
            marginBottom: '0.45rem'
          }}
        >
          {label} {required && <span style={{ color: 'var(--status-danger)' }}>*</span>}
        </label>
      )}

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {Icon && (
          <div
            style={{
              position: 'absolute',
              left: '14px',
              color: 'var(--text-dim)',
              display: 'flex',
              alignItems: 'center',
              pointerEvents: 'none'
            }}
          >
            <Icon size={18} />
          </div>
        )}

        <input
          id={inputId}
          name={name}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          style={{
            width: '100%',
            padding: Icon ? '0.7rem 1rem 0.7rem 2.6rem' : '0.7rem 1rem',
            background: 'var(--surface-input)',
            border: error
              ? '1px solid var(--status-danger)'
              : '1px solid var(--glass-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-main)',
            fontSize: '0.95rem',
            outline: 'none',
            transition: 'var(--transition-smooth)'
          }}
          onFocus={(e) => {
            if (!error) e.target.style.borderColor = 'var(--primary-glow)';
            e.target.style.boxShadow = '0 0 0 3px rgba(56, 189, 248, 0.15)';
          }}
          onBlur={(e) => {
            if (!error) e.target.style.borderColor = 'var(--glass-border)';
            e.target.style.boxShadow = 'none';
          }}
          {...props}
        />
      </div>

      {error ? (
        <p style={{ color: 'var(--status-danger)', fontSize: '0.8rem', marginTop: '0.35rem', margin: 0 }}>
          {error}
        </p>
      ) : helperText ? (
        <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginTop: '0.35rem', margin: 0 }}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
};

export default Input;
