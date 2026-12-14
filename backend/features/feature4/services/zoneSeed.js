// Adds DEMO beach zones when the collection is empty. Safe to call repeatedly.
import BeachZone from '../models/BeachZone.js';

export const DEMO_ZONES = [
  ['Laboni Beach', 'Safe', 21.4272, 92.0040, 300, 'Demo: swim near lifeguards only.'],
  ['Sugandha Beach', 'Caution', 21.4350, 91.9990, 300, 'Demo: watch for changing tide.'],
  ['Kolatoli Beach', 'Caution', 21.4180, 92.0020, 300, 'Demo: busy water-sports area.'],
  ['Inani rocky area', 'Dangerous', 21.2672, 92.0080, 350, 'Demo: sharp rocks and coral.'],
  ['Demo restricted area', 'Restricted', 21.4420, 91.9955, 250, 'Demo: no entry.']
];

let seededThisProcess = false;

export const upsertDemoZones = async () => {
  for (const [name, status, latitude, longitude, radiusM, note] of DEMO_ZONES) {
    await BeachZone.updateOne(
      { name },
      { $setOnInsert: { name, status, latitude, longitude, radiusM, note, isSample: true } },
      { upsert: true }
    );
  }
  return DEMO_ZONES.length;
};

export const ensureZonesSeeded = async () => {
  if (seededThisProcess) return;
  try {
    const count = await BeachZone.estimatedDocumentCount();
    if (count === 0) {
      await upsertDemoZones();
      console.log(`🏖️ [Feature4 Safety Map]: Seeded ${DEMO_ZONES.length} demo beach zones.`);
    }
    seededThisProcess = true;
  } catch (error) {
    console.warn('[Feature4 Safety Map] Demo zone seed skipped:', error.message);
  }
};
