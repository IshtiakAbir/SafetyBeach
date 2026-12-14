// Adds DEMO beach zones. Safe to run again: existing zones are not changed or deleted.
// Run from the backend folder:  node features/feature4/scripts/seedZones.js
import mongoose from 'mongoose';
import connectDB from '../../../config/db.js';
import BeachZone from '../models/BeachZone.js';

const zones = [
  ['Laboni Beach', 'Safe', 21.4272, 92.0040, 300, 'Demo: swim near lifeguards only.'],
  ['Sugandha Beach', 'Caution', 21.4350, 91.9990, 300, 'Demo: watch for changing tide.'],
  ['Kolatoli Beach', 'Caution', 21.4180, 92.0020, 300, 'Demo: busy water-sports area.'],
  ['Inani rocky area', 'Dangerous', 21.2672, 92.0080, 350, 'Demo: sharp rocks and coral.'],
  ['Demo restricted area', 'Restricted', 21.4420, 91.9955, 250, 'Demo: no entry.']
];

if (!(await connectDB())) process.exit(1);
for (const [name, status, latitude, longitude, radiusM, note] of zones) {
  await BeachZone.updateOne(
    { name },
    { $setOnInsert: { name, status, latitude, longitude, radiusM, note, isSample: true } },
    { upsert: true }
  );
}
console.log(`Demo zones ready (${zones.length}).`);
await mongoose.disconnect();
