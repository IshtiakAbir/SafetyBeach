/**
 * Feature 1 — Favourite Beaches & Tourist Locations
 * Member 1
 *
 * This file acts as the layout wrapper for all feature1 sub-routes.
 * FavouritesProvider is mounted here so context is shared across
 * DiscoverPlaces, LocationDetails, and MyFavourites without re-fetching.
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
