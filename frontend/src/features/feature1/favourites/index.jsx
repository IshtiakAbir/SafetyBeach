// Favourites sub-module barrel exports
// Used by App.jsx for lazy imports and by Feature1Layout

export { default as DiscoverPlaces } from './pages/DiscoverPlaces.jsx';
export { default as LocationDetails } from './pages/LocationDetails.jsx';
export { default as MyFavourites } from './pages/MyFavourites.jsx';
export { FavouritesProvider, useFavourites } from './hooks/FavouritesContext.jsx';
