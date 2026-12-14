// Adds DEMO beach zones. Safe to run again: existing zones are not changed or deleted.
// Run from the backend folder:  node features/feature4/scripts/seedZones.js
import mongoose from 'mongoose';
import connectDB from '../../../config/db.js';
import { upsertDemoZones } from '../services/zoneSeed.js';

if (!(await connectDB())) process.exit(1);
const count = await upsertDemoZones();
console.log(`Demo zones ready (${count}).`);
await mongoose.disconnect();
