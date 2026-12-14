// MODULE 4: Beach Safety Status & Interactive Map
import express from 'express';
import mongoose from 'mongoose';
import { protect } from '../../middleware/authMiddleware.js';
import BeachZone from './models/BeachZone.js';
import { ensureZonesSeeded } from './services/zoneSeed.js';

const router = express.Router();

const adminOnly = (req, res, next) => (req.user?.role === 'admin'
  ? next()
  : res.status(403).json({ success: false, message: 'Admin access required.' }));

const fields = (body) => {
  const out = {};
  for (const key of ['name', 'status', 'latitude', 'longitude', 'radiusM', 'note']) {
    if (body[key] !== undefined && body[key] !== '') out[key] = body[key];
  }
  if (body.note === '') out.note = '';
  return out;
};

const handle = (res, error) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Please check the zone details (radius must be 25-5000 m).' });
  }
  console.error('Beach zone error:', error);
  return res.status(500).json({ success: false, message: 'Beach zone request failed.' });
};

router.get('/zones', protect, async (req, res) => {
  try {
    await ensureZonesSeeded();
    const zones = await BeachZone.find().sort({ name: 1 }).lean();
    res.json({ success: true, zones });
  } catch (error) { handle(res, error); }
});

router.post('/zones', protect, adminOnly, async (req, res) => {
  try {
    const zone = await BeachZone.create(fields(req.body));
    res.status(201).json({ success: true, zone });
  } catch (error) { handle(res, error); }
});

router.patch('/zones/:id', protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid zone ID.' });
    // An admin edit means the record is no longer just sample data
    const zone = await BeachZone.findByIdAndUpdate(req.params.id, { ...fields(req.body), isSample: false }, { new: true, runValidators: true });
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found.' });
    res.json({ success: true, zone });
  } catch (error) { handle(res, error); }
});

router.delete('/zones/:id', protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid zone ID.' });
    const zone = await BeachZone.findByIdAndDelete(req.params.id);
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found.' });
    res.json({ success: true });
  } catch (error) { handle(res, error); }
});

export default router;
