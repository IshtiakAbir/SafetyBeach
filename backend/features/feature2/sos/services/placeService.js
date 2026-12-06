import Location from '../../../../models/Location.js';
import { haversineKm } from './geoUtils.js';

/**
 * Finds the nearest named place (beach / attraction) to a coordinate so
 * responders get a human-readable hint like "Near: Sugandha Point".
 *
 * Uses the shared `locations` collection (read-only) and falls back to a
 * small built-in list if that collection is empty.
 */
const FALLBACK_PLACES = [
  { name: "Cox's Bazar Sea Beach (Laboni Point)", lat: 21.4372, lng: 91.9768 },
  { name: 'Sugandha Point', lat: 21.4262, lng: 91.9796 },
  { name: 'Kolatoli Beach', lat: 21.4121, lng: 91.9829 },
  { name: 'Himchari', lat: 21.3550, lng: 92.0230 },
  { name: 'Inani Beach', lat: 21.2300, lng: 92.0446 },
  { name: 'Kuakata Sea Beach', lat: 21.8160, lng: 90.1200 },
  { name: "Saint Martin's Island", lat: 20.6280, lng: 92.3230 }
];

let cache = { at: 0, places: [] };
const CACHE_MS = 10 * 60 * 1000;

const loadPlaces = async () => {
  if (Date.now() - cache.at < CACHE_MS && cache.places.length) return cache.places;
  let places = [];
  try {
    const docs = await Location.find(
      { isActive: true, latitude: { $ne: null }, longitude: { $ne: null }, category: { $in: ['Beach', 'Tourist Attraction'] } },
      { name: 1, latitude: 1, longitude: 1 }
    ).lean();
    places = docs.map((d) => ({ name: d.name, lat: d.latitude, lng: d.longitude }));
  } catch {
    /* ignore — fall back below */
  }
  if (!places.length) places = FALLBACK_PLACES;
  cache = { at: Date.now(), places };
  return places;
};

export const findNearestPlace = async (lat, lng) => {
  const places = await loadPlaces();
  let best = null;
  for (const p of places) {
    const d = haversineKm(lat, lng, p.lat, p.lng);
    if (!best || d < best.distanceKm) best = { name: p.name, distanceKm: d };
  }
  if (!best) return undefined;
  return { name: best.name, distanceKm: Math.round(best.distanceKm * 100) / 100 };
};
