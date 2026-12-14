import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import FavouriteButton from './FavouriteButton.jsx';

const CATEGORY_COLORS = {
  Beach: '#0284c7',
  Hotel: '#10b981',
  Restaurant: '#f59e0b',
  'Tourist Attraction': '#8b5cf6',
};

const CATEGORY_LABELS = {
  Beach: '🏖️ Beach',
  Hotel: '🏨 Hotel',
  Restaurant: '🍽️ Restaurant',
  'Tourist Attraction': '🗺️ Attraction',
};

/**
 * LocationCard — premium destination card with image, favourite button, details link.
 */
const LocationCard = ({ location, onFavouriteError }) => {
  const [hovered, setHovered] = React.useState(false);
  const [imgErr, setImgErr] = React.useState(false);
  const accent = CATEGORY_COLORS[location.category] || '#0284c7';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '20px',
        overflow: 'hidden',
        background: 'rgba(16, 28, 44, 0.9)',
        border: `1px solid ${hovered ? accent + '55' : 'rgba(255,255,255,0.07)'}`,
        boxShadow: hovered
          ? `0 24px 60px rgba(0,0,0,0.5), 0 0 0 1px ${accent}30`
          : '0 4px 20px rgba(0,0,0,0.3)',
        transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* ── Image Section ── */}
      <div style={{ position: 'relative', height: '210px', overflow: 'hidden', flexShrink: 0 }}>
        {!imgErr && location.coverImage ? (
          <img
            src={location.coverImage}
            alt={location.name}
            loading="lazy"
            onError={() => setImgErr(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: hovered ? 'scale(1.07)' : 'scale(1)',
              transition: 'transform 0.5s ease',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: `linear-gradient(135deg, ${accent}60, ${accent}30)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '3rem',
            }}
          >
            {location.category === 'Beach' ? '🏖️' :
             location.category === 'Hotel' ? '🏨' :
             location.category === 'Restaurant' ? '🍽️' : '🗺️'}
          </div>
        )}
        {/* Gradient overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, transparent 50%, rgba(10,18,30,0.75) 100%)',
          }}
        />
        {/* Category badge */}
        <div
          style={{
            position: 'absolute',
            top: '0.75rem',
            left: '0.75rem',
            padding: '0.2rem 0.65rem',
            borderRadius: '100px',
            background: accent,
            fontSize: '0.72rem',
            fontWeight: '700',
            color: '#fff',
            letterSpacing: '0.03em',
          }}
        >
          {CATEGORY_LABELS[location.category] || location.category}
        </div>
        {/* Favourite button */}
        <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }}>
          <FavouriteButton locationId={location._id} size="sm" onError={onFavouriteError} />
        </div>
      </div>

      {/* ── Card Body ── */}
      <div
        style={{
          padding: '1.1rem 1.25rem 1.4rem',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
        }}
      >
        <h3
          style={{
            margin: '0 0 0.3rem',
            fontSize: '1.05rem',
            fontWeight: '700',
            color: '#fff',
            fontFamily: 'var(--font-heading)',
            lineHeight: 1.3,
          }}
        >
          {location.name}
        </h3>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            marginBottom: '0.65rem',
            color: 'rgba(255,255,255,0.45)',
            fontSize: '0.78rem',
          }}
        >
          <MapPin size={12} style={{ flexShrink: 0 }} />
          {location.district || "Cox's Bazar"}
        </div>
        <p
          style={{
            margin: '0 0 1rem',
            fontSize: '0.84rem',
            color: 'rgba(255,255,255,0.5)',
            lineHeight: 1.6,
            flex: 1,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {location.shortDescription}
        </p>
        <Link
          to={`/dashboard/feature1/places/${location._id}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.84rem',
            fontWeight: '700',
            color: accent,
            textDecoration: 'none',
            transition: 'gap 0.2s',
          }}
        >
          View Details
          <ArrowRight
            size={14}
            style={{
              transform: hovered ? 'translateX(3px)' : 'translateX(0)',
              transition: 'transform 0.2s',
            }}
          />
        </Link>
      </div>
    </div>
  );
};

export default LocationCard;
