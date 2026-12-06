/**
 * Promote an existing user to role "admin" so they can use the
 * SOS Responder Console.
 *
 * Usage (from the backend folder):
 *   node --env-file=.env features/feature2/sos/scripts/makeAdmin.js you@example.com
 */
import mongoose from 'mongoose';

const email = (process.argv[2] || '').toLowerCase().trim();
if (!email) {
  console.error('Usage: node --env-file=.env features/feature2/sos/scripts/makeAdmin.js <email>');
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is not set. Run with --env-file=.env from the backend folder.');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const res = await mongoose.connection.collection('users').updateOne({ email }, { $set: { role: 'admin' } });
console.log(res.matchedCount ? `✅ ${email} is now an admin (log out and back in).` : `❌ No user found with email ${email}`);
await mongoose.disconnect();
