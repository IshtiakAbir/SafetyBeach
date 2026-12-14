/**
 * (Re)seed the sample emergency responders.
 * The server already auto-seeds when the collection is empty; use this
 * with --reset to wipe ONLY the sample entries and insert them again.
 *
 * Usage (from the backend folder):
 *   node --env-file=.env features/feature2/sos/scripts/seedResponders.js [--reset]
 */
import mongoose from 'mongoose';
import EmergencyResponder from '../models/EmergencyResponder.js';
import { seedRespondersIfEmpty } from '../services/responderService.js';

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is not set. Run with --env-file=.env from the backend folder.');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
if (process.argv.includes('--reset')) {
  const { deletedCount } = await EmergencyResponder.deleteMany({ isSample: true });
  console.log(`Removed ${deletedCount} sample responder(s).`);
}
await EmergencyResponder.init();
const n = await seedRespondersIfEmpty();
console.log(n ? `✅ Inserted ${n} sample responders.` : 'ℹ️  Responders already exist — nothing inserted (use --reset to replace samples).');
await mongoose.disconnect();
