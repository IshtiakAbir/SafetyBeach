import React from 'react';

/**
 * LocationSkeleton — shimmer placeholder cards during loading.
 */
const shimmer = {
  background: 'linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%)',
  backgroundSize: '200% 100%',
  animation: 'skeletonShimmer 1.4s infinite linear',
  borderRadius: '8px',
};

const LocationSkeleton = () => (
  <div
    style={{
      borderRadius: '20px',
      overflow: 'hidden',
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.07)',
    }}
  >
    {/* Image placeholder */}
    <div style={{ height: '210px', ...shimmer, borderRadius: 0 }} />
    <div style={{ padding: '1.25rem 1.4rem 1.5rem' }}>
      {/* Category badge */}
      <div style={{ width: '80px', height: '22px', marginBottom: '0.75rem', ...shimmer }} />
      {/* Title */}
      <div style={{ width: '75%', height: '20px', marginBottom: '0.5rem', ...shimmer }} />
      {/* Subtitle */}
      <div style={{ width: '50%', height: '14px', marginBottom: '1rem', ...shimmer }} />
      {/* Description */}
      <div style={{ width: '100%', height: '12px', marginBottom: '0.4rem', ...shimmer }} />
      <div style={{ width: '85%', height: '12px', marginBottom: '1.25rem', ...shimmer }} />
      {/* CTA */}
      <div style={{ width: '100px', height: '34px', ...shimmer }} />
    </div>
    <style>{`
      @keyframes skeletonShimmer {
        0% { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
    `}</style>
  </div>
);

export const LocationSkeletonGrid = ({ count = 8 }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: '1.5rem',
    }}
  >
    {Array.from({ length: count }).map((_, i) => (
      <LocationSkeleton key={i} />
    ))}
  </div>
);

export default LocationSkeleton;
