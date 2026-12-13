import { CURRENCY, NIGHT_SURCHARGE_PCT, VEHICLE_TYPES } from './bookingConfig.js';
import { estimateRouteOffline, getDrivingRoute } from './routingService.js';

const round = (n) => Math.round(n);

const isIslandPoint = (point) => {
  if (!point) return false;
  if (point.isIsland) return true;
  return /island|adinath|sonadia|maheshkhali|saint martin/i.test(point.name || '');
};

export const isNightTime = (hour) => hour >= 22 || hour < 6;

/**
 * Parses "YYYY-MM-DD" + "HH:mm" as Bangladesh local time (UTC+06:00, no DST)
 * so the server's own timezone never shifts the pickup time.
 */
export const parsePickupDateTime = (date, time) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) || !/^\d{2}:\d{2}$/.test(String(time || ''))) {
    return null;
  }
  const dt = new Date(`${date}T${time}:00+06:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

/** Returns the hour (0-23) of a Date in Bangladesh local time. */
export const bdHour = (dt) => (dt.getUTCHours() + 6) % 24;

/**
 * Checks whether a vehicle type is valid for a pickup/destination pair.
 */
export const validateVehicleForRoute = (vehicleTypeId, pickup, destination) => {
  const vt = VEHICLE_TYPES[vehicleTypeId];
  if (!vt) return { ok: false, message: 'Unknown vehicle type selected.' };

  const involvesIsland = isIslandPoint(pickup) || isIslandPoint(destination);
  if (vt.waterRoute && !involvesIsland) {
    return {
      ok: false,
      message: 'Speedboats only operate on routes to or from an island / jetty point. Pick a road vehicle instead.'
    };
  }
  return { ok: true, involvesIsland };
};

/**
 * Builds a full fare quote for one vehicle type.
 * `route` is the result of getDrivingRoute() (OSRM) or a water-route estimate.
 */
export const computeFare = ({ vehicleTypeId, route, pickupHour, discountPct = 0 }) => {
  const vt = VEHICLE_TYPES[vehicleTypeId];
  const baseFare = vt.baseFare;
  const distanceFare = round(route.distanceKm * vt.perKm);
  const timeFare = round(route.durationMins * vt.perMin);
  const raw = baseFare + distanceFare + timeFare;
  const minimumApplied = raw < vt.minimumFare;
  const beforeSurcharge = Math.max(raw, vt.minimumFare);
  const nightSurcharge = isNightTime(pickupHour) ? round((beforeSurcharge * NIGHT_SURCHARGE_PCT) / 100) : 0;
  const subtotal = beforeSurcharge + nightSurcharge;
  const premiumDiscount = discountPct > 0 ? round((subtotal * discountPct) / 100) : 0;

  return {
    baseFare,
    distanceFare,
    timeFare,
    minimumApplied,
    nightSurcharge,
    subtotal,
    premiumDiscountPct: discountPct,
    premiumDiscount,
    total: subtotal - premiumDiscount,
    currency: CURRENCY
  };
};

/**
 * Resolves the route for a vehicle: speedboats use a straight water estimate,
 * road vehicles use the OSRM external API (with fallback).
 */
export const resolveRouteForVehicle = async (vehicleTypeId, pickup, destination, roadRouteCache = {}) => {
  const vt = VEHICLE_TYPES[vehicleTypeId];
  if (vt.waterRoute) {
    const water = estimateRouteOffline(pickup, destination, { tortuosity: 1.08, avgSpeedKmh: 36 });
    return { ...water, durationMins: water.durationMins + 10, provider: 'Water route estimate' };
  }
  if (!roadRouteCache.road) {
    roadRouteCache.road = await getDrivingRoute(pickup, destination);
  }
  const road = roadRouteCache.road;
  // OSRM gives car duration; scale for slower/faster vehicles.
  const speedFactor = { cng: 1.15, motorbike: 0.9, sedan: 1, suv: 1.05, chander_gari: 1.15, tourist_bus: 1.3 }[vehicleTypeId] || 1;
  return { ...road, durationMins: Math.max(1, Math.round(road.durationMins * speedFactor)) };
};
