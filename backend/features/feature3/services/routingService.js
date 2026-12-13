import axios from 'axios';
import { haversineDistanceKm } from './distanceService.js';

/**
 * EXTERNAL API INTEGRATION — OSRM (Open Source Routing Machine)
 * ------------------------------------------------------------
 * Used by Module 3 (Vehicle Booking System) to get the REAL road distance
 * and driving duration between a pickup location and a destination.
 *
 * Public endpoint (free, no API key):
 *   GET https://router.project-osrm.org/route/v1/driving/{lng1},{lat1};{lng2},{lat2}?overview=false
 *
 * The base URL can be overridden with OSRM_BASE_URL in backend/.env
 * (e.g. if you self-host OSRM). If the API is unreachable or times out,
 * we fall back to a Haversine estimate so bookings never break.
 */

const OSRM_BASE_URL = (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, '');
const OSRM_TIMEOUT_MS = Number(process.env.OSRM_TIMEOUT_MS) || 6000;

// Small in-memory cache so repeated quotes for the same pair don't hit the API again.
const CACHE_TTL_MS = 30 * 60 * 1000;
const routeCache = new Map();

const cacheKey = (a, b) =>
  `${a.latitude.toFixed(4)},${a.longitude.toFixed(4)}|${b.latitude.toFixed(4)},${b.longitude.toFixed(4)}`;

/**
 * Fallback estimate when OSRM is unavailable (or for water routes).
 */
export const estimateRouteOffline = (origin, destination, { tortuosity = 1.22, avgSpeedKmh = 28 } = {}) => {
  const straight = haversineDistanceKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude);
  const distanceKm = Math.round(straight * tortuosity * 100) / 100;
  const durationMins = Math.max(1, Math.round((distanceKm / avgSpeedKmh) * 60));
  return {
    distanceKm,
    durationMins,
    straightLineDistanceKm: straight,
    source: 'estimate',
    provider: 'Haversine fallback'
  };
};

/**
 * Fetches real driving distance/duration from OSRM.
 * @returns {{distanceKm:number, durationMins:number, straightLineDistanceKm:number, source:'osrm'|'estimate', provider:string}}
 */
export const getDrivingRoute = async (origin, destination) => {
  const straight = haversineDistanceKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude);

  if (straight === 0) {
    return { distanceKm: 0, durationMins: 1, straightLineDistanceKm: 0, source: 'estimate', provider: 'Same point' };
  }

  const key = cacheKey(origin, destination);
  const cached = routeCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }

  try {
    const coords = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
    const { data } = await axios.get(`${OSRM_BASE_URL}/route/v1/driving/${coords}`, {
      params: { overview: 'false', alternatives: 'false', steps: 'false' },
      timeout: OSRM_TIMEOUT_MS,
      headers: { 'User-Agent': 'SafetyBeach-CSE471/1.0' }
    });

    const route = data?.code === 'Ok' && Array.isArray(data.routes) ? data.routes[0] : null;
    if (!route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) {
      throw new Error(`OSRM returned no usable route (code: ${data?.code || 'unknown'})`);
    }

    const value = {
      distanceKm: Math.round((route.distance / 1000) * 100) / 100,
      durationMins: Math.max(1, Math.round(route.duration / 60)),
      straightLineDistanceKm: straight,
      source: 'osrm',
      provider: 'OSRM Routing API'
    };
    routeCache.set(key, { at: Date.now(), value });
    return value;
  } catch (err) {
    console.warn(`⚠️ [Feature 3 OSRM]: ${err.message} — using Haversine fallback.`);
    return estimateRouteOffline(origin, destination);
  }
};
