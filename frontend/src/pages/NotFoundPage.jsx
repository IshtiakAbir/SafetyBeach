import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Home, ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button';

export const NotFoundPage = () => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 180px)',
        textAlign: 'center',
        padding: '2rem 1.5rem'
      }}
      className="animate-fade-in"
    >
      <div
        style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          background: 'rgba(239, 68, 68, 0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#f87171',
          marginBottom: '1.5rem'
        }}
      >
        <AlertCircle size={40} />
      </div>

      <h1 style={{ fontSize: '3.5rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
        404
      </h1>
      <h2 style={{ fontSize: '1.5rem', margin: '0.5rem 0 1rem 0' }}>
        Coastal Territory Not Found
      </h2>
      <p
        style={{
          color: 'var(--text-muted)',
          maxWidth: '460px',
          marginBottom: '2rem',
          fontSize: '0.95rem'
        }}
      >
        The coastal coordinate or page you requested does not exist or may have drifted into the deep sea.
      </p>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <Link to="/">
          <Button variant="primary" icon={Home}>
            Back to SafetyBeach
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
