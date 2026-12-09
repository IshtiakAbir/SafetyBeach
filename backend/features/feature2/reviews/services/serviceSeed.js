import mongoose from 'mongoose';
import TourismService from '../models/TourismService.js';
import SAMPLE_SERVICES from '../data/sampleServices.js';

/** Insert sample tourism services once (only when the collection is empty). */
export const seedServicesIfEmpty = async () => {
  try {
    const count = await TourismService.estimatedDocumentCount();
    if (count === 0) {
      await TourismService.insertMany(SAMPLE_SERVICES.map((s) => ({ ...s, isSample: true })));
      console.log(`⭐ [Feature2 Reviews]: Seeded ${SAMPLE_SERVICES.length} sample tourism services.`);
      return;
    }
    // Backfill cover photos for sample services created before photos were added
    const ops = SAMPLE_SERVICES.filter((s) => s.coverImage).map((s) => ({
      updateOne: { filter: { slug: s.slug, $or: [{ coverImage: { $exists: false } }, { coverImage: '' }] }, update: { $set: { coverImage: s.coverImage } } }
    }));
    if (ops.length) {
      const r = await TourismService.bulkWrite(ops);
      if (r.modifiedCount) console.log(`⭐ [Feature2 Reviews]: Added photos to ${r.modifiedCount} tourism services.`);
    }
  } catch (e) {
    console.error('[Feature2 Reviews] Service seed failed:', e.message);
  }
};

let scheduled = false;
export const startServiceSeed = () => {
  if (scheduled) return;
  scheduled = true;
  if (mongoose.connection.readyState === 1) seedServicesIfEmpty();
  else mongoose.connection.once('open', seedServicesIfEmpty);
};
