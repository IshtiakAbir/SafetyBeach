import React from 'react';
import { Heart } from 'lucide-react';
import { useFavourites } from '../hooks/FavouritesContext.jsx';

/**
 * FavouriteButton — floating heart icon on a location card/hero.
 * Calls context toggle; shows optimistic filled/outlined state.
 */
const FavouriteButton = ({ locationId, size = 'md', onError }) => {
  const { isSaved, isPending, toggle } = useFavourites();
  const saved = isSaved(locationId);
  const pending = isPending(locationId);

  const dim = size === 'lg' ? 22 : size === 'sm' ? 14 : 18;
  const pad = size === 'lg' ? '0.65rem' : size === 'sm' ? '0.3rem' : '0.5rem';

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;
    try {
      await toggle(locationId);
    } catch (err) {
      if (onError) onError(err.message || 'Could not update favourites');
    }
  };

  return (
    <button
      onClick={handleClick}
      title={saved ? 'Remove from favourites' : 'Save to favourites'}
      aria-label={saved ? 'Remove from favourites' : 'Save to favourites'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${dim + 20}px`,
        height: `${dim + 20}px`,
        borderRadius: '50%',
        background: saved ? 'rgba(239, 68, 68, 0.9)' : 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(8px)',
        border: saved ? '1px solid rgba(239,68,68,0.6)' : '1px solid rgba(255,255,255,0.2)',
        cursor: pending ? 'wait' : 'pointer',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        transform: pending ? 'scale(0.92)' : 'scale(1)',
        flexShrink: 0,
      }}
    >
      <Heart
        size={dim}
        style={{
          fill: saved ? '#fff' : 'transparent',
          stroke: saved ? '#fff' : 'rgba(255,255,255,0.9)',
          transition: 'all 0.2s',
        }}
      />
    </button>
  );
};

export default FavouriteButton;
