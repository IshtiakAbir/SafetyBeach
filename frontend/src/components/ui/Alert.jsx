import React from 'react';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';

/**
 * Notification / Alert banner component
 */
export const Alert = ({
  type = 'info', // 'info' | 'success' | 'warning' | 'danger'
  message,
  onClose,
  style = {}
}) => {
  if (!message) return null;

  const icons = {
    info: Info,
    success: CheckCircle,
    warning: AlertCircle,
    danger: AlertCircle
  };

  const Icon = icons[type] || Info;

  const styles = {
    info: {
      bg: 'rgba(2, 132, 199, 0.15)',
      border: '1px solid rgba(56, 189, 248, 0.35)',
      color: '#38bdf8'
    },
    success: {
      bg: 'rgba(16, 185, 129, 0.15)',
      border: '1px solid rgba(16, 185, 129, 0.35)',
      color: '#34d399'
    },
    warning: {
      bg: 'rgba(245, 158, 11, 0.15)',
      border: '1px solid rgba(245, 158, 11, 0.35)',
      color: '#fbbf24'
    },
    danger: {
      bg: 'rgba(239, 68, 68, 0.15)',
      border: '1px solid rgba(239, 68, 68, 0.35)',
      color: '#f87171'
    }
  };

  const currentStyle = styles[type] || styles.info;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.85rem 1.15rem',
        borderRadius: 'var(--radius-md)',
        background: currentStyle.bg,
        border: currentStyle.border,
        color: currentStyle.color,
        marginBottom: '1rem',
        fontSize: '0.9rem',
        fontWeight: '500',
        ...style
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        <Icon size={18} />
        <span>{message}</span>
      </div>

      {onClose && (
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center'
          }}
          title="Dismiss"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

export default Alert;
