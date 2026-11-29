import React, { createContext, useContext, useState, useCallback } from 'react';
import { addFavourite, removeFavourite, fetchFavouriteStatus } from '../services/favouritesApi.js';

/**
 * FavouritesContext — Keeps favourite state in sync across all feature1 pages.
 * Wrap feature1 routes with <FavouritesProvider>.
 */
const FavouritesContext = createContext(null);

export const FavouritesProvider = ({ children }) => {
  // Set of location ID strings that are currently saved
  const [savedIds, setSavedIds] = useState(new Set());
  const [pendingIds, setPendingIds] = useState(new Set()); // IDs with an in-flight request

  const isSaved = useCallback((locationId) => savedIds.has(String(locationId)), [savedIds]);
  const isPending = useCallback((locationId) => pendingIds.has(String(locationId)), [pendingIds]);

  const initSavedIds = useCallback((ids) => {
    setSavedIds(new Set(ids.map(String)));
  }, []);

  const toggle = useCallback(
    async (locationId) => {
      const id = String(locationId);
      if (pendingIds.has(id)) return; // Prevent double-click race

      setPendingIds((prev) => new Set([...prev, id]));
      const wasSaved = savedIds.has(id);

      // Optimistic update
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(id);
        else next.add(id);
        return next;
      });

      try {
        if (wasSaved) {
          await removeFavourite(id);
        } else {
          await addFavourite(id);
        }
      } catch (err) {
        // Revert on error
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(id);
          else next.delete(id);
          return next;
        });
        throw err;
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [savedIds, pendingIds]
  );

  return (
    <FavouritesContext.Provider value={{ isSaved, isPending, initSavedIds, toggle, savedIds }}>
      {children}
    </FavouritesContext.Provider>
  );
};

export const useFavourites = () => {
  const ctx = useContext(FavouritesContext);
  if (!ctx) throw new Error('useFavourites must be used within FavouritesProvider');
  return ctx;
};
