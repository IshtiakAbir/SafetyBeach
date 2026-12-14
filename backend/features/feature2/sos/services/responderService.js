import mongoose from 'mongoose';
import EmergencyResponder from '../models/EmergencyResponder.js';
import SAMPLE_RESPONDERS from '../data/sampleResponders.js';

/** Default search radius for "nearby" responders, in km. */
export const DEFAULT_RADIUS_KM = 25;

/**
 * Which responder types should be alerted for each emergency type.
 * The first type in each list is the most relevant one.
 */
export const DISPATCH_MATRIX = {
  DROWNING: ['LIFEGUARD', 'COAST_GUARD', 'AMBULANCE', 'TOURIST_POLICE'],
  MEDICAL: ['AMBULANCE', 'LIFEGUARD', 'TOURIST_POLICE'],
  INJURY: ['AMBULANCE', 'LIFEGUARD', 'TOURIST_POLICE'],
  LOST: ['TOURIST_POLICE', 'LIFEGUARD'],
  THEFT_ASSAULT: ['TOURIST_POLICE'],
  OTHER: ['TOURIST_POLICE', 'LIFEGUARD', 'AMBULANCE']
};

/**
 * Find available responders near a point using MongoDB's $geoNear.
 * Returns plain objects with an added `distanceKm` field, nearest first.
 */
export const findNearbyResponders = async ({ lat, lng, radiusKm = DEFAULT_RADIUS_KM, types, limit = 20 }) => {
  // Make sure the 2dsphere index exists before running $geoNear
  await EmergencyResponder.init();

  const query = { available: true };
  if (Array.isArray(types) && types.length) query.type = { $in: types };

  const results = await EmergencyResponder.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceMeters',
        maxDistance: radiusKm * 1000,
        spherical: true,
        query
      }
    },
    { $limit: limit }
  ]);

  return results.map((r) => ({
    _id: r._id,
    name: r.name,
    type: r.type,
    phone: r.phone,
    email: r.email,
    area: r.area,
    location: r.location,
    isSample: r.isSample,
    distanceKm: Math.round((r.distanceMeters / 1000) * 100) / 100
  }));
};

/**
 * Pick who to alert for an SOS: up to `perType` nearest responders of each
 * relevant type. If nothing is inside the radius, fall back to the single
 * nearest responder of any type (no distance limit) so an SOS is never
 * left with nobody notified.
 */
export const selectRespondersForSOS = async ({ lat, lng, emergencyType, perType = 2 }) => {
  const types = DISPATCH_MATRIX[emergencyType] || DISPATCH_MATRIX.OTHER;
  const nearby = await findNearbyResponders({ lat, lng, types, limit: 50 });

  const picked = [];
  for (const t of types) {
    picked.push(...nearby.filter((r) => r.type === t).slice(0, perType));
  }

  if (picked.length === 0) {
    const anyNearest = await findNearbyResponders({ lat, lng, radiusKm: 20000, limit: 1 });
    picked.push(...anyNearest);
  }
  return picked;
};

/** Seed sample responders once, only if the collection is empty. */
export const seedRespondersIfEmpty = async () => {
  try {
    const count = await EmergencyResponder.estimatedDocumentCount();
    if (count > 0) return 0;
    await EmergencyResponder.insertMany(
      SAMPLE_RESPONDERS.map(({ coordinates, ...rest }) => ({
        ...rest,
        isSample: true,
        location: { type: 'Point', coordinates }
      }))
    );
    console.log(`🆘 [Feature2 SOS]: Seeded ${SAMPLE_RESPONDERS.length} sample emergency responders.`);
    return SAMPLE_RESPONDERS.length;
  } catch (e) {
    console.error('[Feature2 SOS] Responder seed failed:', e.message);
    return 0;
  }
};

let seedScheduled = false;
export const startResponderSeed = () => {
  if (seedScheduled) return;
  seedScheduled = true;
  if (mongoose.connection.readyState === 1) seedRespondersIfEmpty();
  else mongoose.connection.once('open', seedRespondersIfEmpty);
};
