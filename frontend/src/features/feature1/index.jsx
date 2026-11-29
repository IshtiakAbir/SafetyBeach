/**
 * Feature 1 — Discover & Save Places
 * Member 1
 *
 * This file acts as the layout wrapper for all feature1 sub-routes.
 * FavouritesProvider is mounted here so context is shared across
 * DiscoverPlaces, LocationDetails, and MyFavourites without re-fetching.
 *
 * App.jsx route structure:
 *   /dashboard/feature1            → DiscoverPlaces (index)
 *   /dashboard/feature1/places/:id → LocationDetails
 *   /dashboard/feature1/favourites → MyFavourites
 */
import React from 'react';
import { Outlet } from 'react-router-dom';
import { FavouritesProvider } from './favourites/hooks/FavouritesContext.jsx';

/**
 * Feature1Layout — wraps all /dashboard/feature1/* routes with
 * a single shared FavouritesProvider instance.
 */
export const Feature1Layout = () => (
  <FavouritesProvider>
    <Outlet />
  </FavouritesProvider>
);

export default Feature1Layout;
