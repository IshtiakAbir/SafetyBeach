/** Small geo helpers for the SOS feature. */

const toRad = (deg) => (deg * Math.PI) / 180;

/** Great-circle distance between two points in km (Haversine formula). */
export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

/**
 * Parse and validate lat/lng from any input (string or number).
 * Returns { lat, lng } or null if invalid.
 */
export const parseLatLng = (latIn, lngIn) => {
  const lat = Number(latIn);
  const lng = Number(lngIn);
  if (latIn === undefined || latIn === null || latIn === '' || lngIn === undefined || lngIn === null || lngIn === '') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
};

/** Google Maps link for a point — handy in emails and the responder console. */
export const mapsLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;
