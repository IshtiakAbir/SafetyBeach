import mongoose from 'mongoose';
import Location from '../../../../models/Location.js';
import BeachFacility from '../models/BeachFacility.js';
import SAMPLE_FACILITIES from '../data/sampleFacilities.js';

/** Link facilities to beaches in the shared `locations` collection by slug (cheap, runs every start). */
export const linkFacilitiesToBeaches = async () => {
  const unlinked = await BeachFacility.find({ beach: { $exists: false }, beachSlug: { $exists: true } }, { beachSlug: 1 }).lean();
  if (!unlinked.length) return 0;
  const locs = await Location.find({ slug: { $in: [...new Set(unlinked.map((f) => f.beachSlug))] } }, { slug: 1, name: 1 }).lean();
  const bySlug = new Map(locs.map((l) => [l.slug, l]));
  let n = 0;
  for (const f of unlinked) {
    const loc = bySlug.get(f.beachSlug);
    if (loc) {
      await BeachFacility.updateOne({ _id: f._id }, { $set: { beach: loc._id, beachName: loc.name } });
      n++;
    }
  }
  return n;
};

/** Insert the sample facilities once (only when the collection is empty). */
export const seedFacilitiesIfEmpty = async ({ force = false } = {}) => {
  try {
    await BeachFacility.init();
    if (force) await BeachFacility.deleteMany({ isSample: true });
    const count = await BeachFacility.estimatedDocumentCount();
    if (count === 0) {
      const now = new Date();
      await BeachFacility.insertMany(
        SAMPLE_FACILITIES.map(({ coordinates, ...f }) => ({
          ...f,
          isSample: true,
          location: { type: 'Point', coordinates },
          statusUpdatedAt: now,
          lastStaffUpdateAt: new Date(now.getTime() - 2 * 3600 * 1000), // 2 h ago → travellers can override
          statusChangedAt: new Date(now.getTime() - 2 * 3600 * 1000),
          statusHistory: [{ status: f.status, source: 'STAFF', note: 'Initial survey (sample data)', by: 'System', at: now }]
        }))
      );
      console.log(`🚻 [Feature2 Facilities]: Seeded ${SAMPLE_FACILITIES.length} sample beach facilities.`);
    }
    const linked = await linkFacilitiesToBeaches();
    if (linked) console.log(`🚻 [Feature2 Facilities]: Linked ${linked} facilities to beaches.`);
  } catch (e) {
    console.error('[Feature2 Facilities] Seed failed:', e.message);
  }
};

let scheduled = false;
export const startFacilitySeed = () => {
  if (scheduled) return;
  scheduled = true;
  if (mongoose.connection.readyState === 1) seedFacilitiesIfEmpty();
  else mongoose.connection.once('open', () => seedFacilitiesIfEmpty());
};
