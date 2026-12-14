import Weather from '../models/Weather.js';
import Alert from '../models/Alert.js';
import Subscriber from '../models/Subscriber.js';
import { evaluateAlerts } from '../services/alertService.js';

export const getAll = async (req, res) => {
  try {
    const data = await Weather.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$location', doc: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$doc' } },
      { $sort: { location: 1 } }
    ]);
    res.json({ status: 'success', total_records: data.length, data });
  } catch {
    res.status(500).json({ status: 'error', message: 'Database read failed.' });
  }
};

export const create = async (req, res) => {
  try {
    const { location, temperature } = req.body;
    if (!location || typeof temperature !== 'number') {
      return res.status(400).json({ status: 'error', message: 'Missing/invalid fields.' });
    }
    const w = await Weather.create(req.body);
    const alerts = await evaluateAlerts(w);
    res.status(201).json({
      status: 'success',
      record_id: w._id,
      alerts_created: alerts.length,
      message: 'Weather data added.'
    });
  } catch {
    res.status(500).json({ status: 'error', message: 'Insertion failed.' });
  }
};

export const getByLocation = async (req, res) => {
  const name = decodeURIComponent(req.params.location).replace(/-/g, ' ');
  const w = await Weather.findOne({
    location: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
  }).sort({ createdAt: -1 });

  if (!w) {
    return res.status(404).json({ status: 'error', message: 'Location not found.' });
  }
  res.json({ status: 'success', data: w });
};

export const getAlerts = async (req, res) => {
  const q = { active: true };
  if (req.query.location) q.location = req.query.location;
  const data = await Alert.find(q).sort({ createdAt: -1 });
  res.json({ status: 'success', total_records: data.length, data });
};

export const subscribe = async (req, res) => {
  const { email, beaches } = req.body;
  if (!email || !Array.isArray(beaches)) {
    return res.status(400).json({ status: 'error', message: 'email and beaches[] required.' });
  }
  const sub = await Subscriber.findOneAndUpdate(
    { email },
    { email, beaches },
    { upsert: true, new: true }
  );
  res.status(201).json({ status: 'success', id: sub._id });
};
