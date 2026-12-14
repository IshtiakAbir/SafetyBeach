import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Compass } from 'lucide-react';

/**
 * EmptyState — shown when no locations/favourites match filters.
 */
const EmptyState = ({
  mode = 'discover', // 'discover' | 'favourites' | 'search'
  onReset,
}) => {
  const configs = {
    discover: {
      emoji: '🌊',
      heading: 'No locations found',
      body: 'Try adjusting your search or filter to find the perfect destination.',
      cta: null,
    },
    favourites: {
      emoji: '🏖️',
      heading: 'Your next adventure is waiting',
      body: 'Save the places you love and find them here whenever you are ready to explore.',
      cta: { label: 'Explore Places', to: '/dashboard/feature1' },
    },
    search: {
      emoji: '🔍',
      heading: 'No results for your search',
      body: 'We couldn\'t find anything matching that query. Try different keywords or browse all places.',
      cta: null,
    },
  };

  const { emoji, heading, body, cta } = configs[mode] || configs.discover;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '5rem 2rem',
        gap: '1.25rem',
      }}
    >
      {/* Illustration */}
      <div
        style={{
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          background: 'rgba(2, 132, 199, 0.1)',
          border: '1px solid rgba(2, 132, 199, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2.8rem',
          marginBottom: '0.5rem',
        }}
      >
        {emoji}
      </div>

      <h3
        style={{
          margin: 0,
          fontSize: '1.4rem',
          fontWeight: '700',
          color: '#fff',
          fontFamily: 'var(--font-heading)',
        }}
      >
        {heading}
      </h3>
      <p style={{ margin: 0, fontSize: '0.95rem', color: 'rgba(255,255,255,0.5)', maxWidth: '400px', lineHeight: 1.6 }}>
        {body}
      </p>

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        {onReset && (
          <button
            onClick={onReset}
            style={{
              padding: '0.6rem 1.4rem',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '10px',
              color: 'rgba(255,255,255,0.75)',
              fontWeight: '600',
              fontSize: '0.9rem',
              cursor: 'pointer',
            }}
          >
            Clear Filters
          </button>
        )}
        {cta && (
          <Link
            to={cta.to}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1.4rem',
              background: 'linear-gradient(135deg, #0284c7, #06b6d4)',
              borderRadius: '10px',
              color: '#fff',
              fontWeight: '700',
              fontSize: '0.9rem',
              textDecoration: 'none',
            }}
          >
            <Compass size={16} />
            {cta.label}
          </Link>
        )}
      </div>
    </div>
  );
};

export default EmptyState;
