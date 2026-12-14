import mongoose from 'mongoose';
import SOSRequest, { EMERGENCY_TYPES, SOS_STATUSES, ACTIVE_STATUSES } from '../models/SOSRequest.js';
import EmergencyResponder, { RESPONDER_TYPES } from '../models/EmergencyResponder.js';
import { findNearbyResponders, selectRespondersForSOS, DEFAULT_RADIUS_KM } from '../services/responderService.js';
import { notifyResponders } from '../services/sosNotifier.js';
import { findNearestPlace } from '../services/placeService.js';
import { parseLatLng } from '../services/geoUtils.js';

/* ─────────────────────────── helpers ─────────────────────────── */

const MAX_HISTORY_POINTS = 200;

// Allowed forward moves for a responder/admin updating an SOS
const TRANSITIONS = {
  PENDING: ['ACKNOWLEDGED', 'EN_ROUTE', 'RESOLVED', 'CANCELLED'],
  ACKNOWLEDGED: ['EN_ROUTE', 'RESOLVED', 'CANCELLED'],
  EN_ROUTE: ['RESOLVED', 'CANCELLED'],
  RESOLVED: [],
  CANCELLED: []
};

const bad = (res, code, message) => res.status(code).json({ success: false, message });
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const isAdmin = (user) => user?.role === 'admin';
const isOwner = (sos, user) => sos.user?.toString() === user._id.toString();

const cleanPhone = (p) => (typeof p === 'string' ? p.replace(/[^\d+\-\s()]/g, '').trim().slice(0, 20) : undefined);

/* ─────────────────────── traveller endpoints ─────────────────────── */

/**
 * POST /api/feature2/sos
 * Body: { lat, lng, accuracy?, emergencyType?, message?, contactPhone?, peopleCount? }
 * Creates an SOS, finds the nearest relevant responders and notifies them.
 */
export const createSOS = async (req, res, next) => {
  try {
    const coords = parseLatLng(req.body.lat, req.body.lng);
    if (!coords) return bad(res, 400, 'A valid location (lat, lng) is required to send an SOS.');

    const emergencyType = EMERGENCY_TYPES.includes(req.body.emergencyType) ? req.body.emergencyType : 'OTHER';
    const peopleCount = Math.min(Math.max(parseInt(req.body.peopleCount, 10) || 1, 1), 50);
    const accuracy = Number.isFinite(Number(req.body.accuracy)) ? Number(req.body.accuracy) : undefined;

    // One active SOS per traveller — return the existing one instead of duplicating
    const existing = await SOSRequest.findOne({ user: req.user._id, status: { $in: ACTIVE_STATUSES } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active SOS. Its location is being shared with responders.',
        data: existing
      });
    }

    const [responders, nearestPlace] = await Promise.all([
      selectRespondersForSOS({ lat: coords.lat, lng: coords.lng, emergencyType }),
      findNearestPlace(coords.lat, coords.lng)
    ]);

    const point = [coords.lng, coords.lat];
    const sos = await SOSRequest.create({
      user: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      contactPhone: cleanPhone(req.body.contactPhone),
      emergencyType,
      message: typeof req.body.message === 'string' ? req.body.message.slice(0, 500) : undefined,
      peopleCount,
      location: { type: 'Point', coordinates: point },
      accuracy,
      nearestPlace,
      locationHistory: [{ coordinates: point, accuracy }],
      lastLocationAt: new Date(),
      notifiedResponders: responders.map((r) => ({
        responder: r._id,
        name: r.name,
        type: r.type,
        phone: r.phone,
        distanceKm: r.distanceKm
      })),
      timeline: [{ status: 'PENDING', note: `SOS raised. ${responders.length} responder(s) alerted.`, by: req.user.name }]
    });

    // Email in the background so the traveller gets an instant response
    notifyResponders(sos, responders, 'NEW EMERGENCY SOS')
      .then(async (sentTo) => {
        if (!sentTo.length) return;
        const emailed = new Set(sentTo);
        sos.notifiedResponders.forEach((n, i) => {
          if (responders[i]?.email && emailed.has(responders[i].email)) n.emailed = true;
        });
        await sos.save().catch(() => {});
      })
      .catch((e) => console.error('[Feature2 SOS] notify failed:', e.message));

    res.status(201).json({
      success: true,
      message: `SOS sent. ${responders.length} nearby responder(s) have been alerted.`,
      data: sos
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/feature2/sos/active — the caller's current active SOS (or null) */
export const getMyActiveSOS = async (req, res, next) => {
  try {
    const sos = await SOSRequest.findOne({ user: req.user._id, status: { $in: ACTIVE_STATUSES } })
      .sort({ createdAt: -1 })
      .select('-locationHistory');
    res.json({ success: true, data: sos });
  } catch (err) {
    next(err);
  }
};

/** GET /api/feature2/sos/my — the caller's SOS history (latest 20) */
export const getMySOSHistory = async (req, res, next) => {
  try {
    const data = await SOSRequest.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('-locationHistory');
    res.json({ success: true, total: data.length, data });
  } catch (err) {
    next(err);
  }
};

/** GET /api/feature2/sos/:id — owner or admin only */
export const getSOSById = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return bad(res, 400, 'Invalid SOS id.');
    const sos = await SOSRequest.findById(req.params.id);
    if (!sos) return bad(res, 404, 'SOS request not found.');
    if (!isOwner(sos, req.user) && !isAdmin(req.user)) return bad(res, 403, 'You cannot view this SOS request.');
    res.json({ success: true, data: sos });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/feature2/sos/:id/location
 * Body: { lat, lng, accuracy? } — live location update while the SOS is active.
 */
export const updateSOSLocation = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return bad(res, 400, 'Invalid SOS id.');
    const coords = parseLatLng(req.body.lat, req.body.lng);
    if (!coords) return bad(res, 400, 'A valid location (lat, lng) is required.');
    const accuracy = Number.isFinite(Number(req.body.accuracy)) ? Number(req.body.accuracy) : undefined;
    const point = [coords.lng, coords.lat];

    const sos = await SOSRequest.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: { $in: ACTIVE_STATUSES } },
      {
        $set: { location: { type: 'Point', coordinates: point }, accuracy, lastLocationAt: new Date() },
        $push: { locationHistory: { $each: [{ coordinates: point, accuracy }], $slice: -MAX_HISTORY_POINTS } }
      },
      { new: true, projection: { locationHistory: 0 } }
    );

    if (!sos) return bad(res, 404, 'No active SOS found to update (it may be resolved or cancelled).');
    res.json({ success: true, message: 'Live location updated.', data: sos });
  } catch (err) {
    next(err);
  }
};

/** PATCH /api/feature2/sos/:id/cancel — traveller cancels (false alarm / safe now) */
export const cancelSOS = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return bad(res, 400, 'Invalid SOS id.');
    const sos = await SOSRequest.findById(req.params.id);
    if (!sos) return bad(res, 404, 'SOS request not found.');
    if (!isOwner(sos, req.user)) return bad(res, 403, 'Only the traveller who raised this SOS can cancel it.');
    if (!ACTIVE_STATUSES.includes(sos.status)) return bad(res, 400, `This SOS is already ${sos.status.toLowerCase()}.`);

    const reason = typeof req.body?.reason === 'string' && req.body.reason.trim() ? req.body.reason.trim().slice(0, 200) : 'Cancelled by traveller — marked safe.';
    sos.status = 'CANCELLED';
    sos.resolvedAt = new Date();
    sos.timeline.push({ status: 'CANCELLED', note: reason, by: req.user.name });
    await sos.save();

    notifyResponders(sos, [], 'SOS CANCELLED').catch(() => {});
    res.json({ success: true, message: 'SOS cancelled. Glad you are safe!', data: sos });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/feature2/sos/responders/nearby?lat=..&lng=..&radiusKm=25&type=LIFEGUARD
 * Lists responders near a point (shown on the SOS page before sending).
 */
export const getNearbyResponders = async (req, res, next) => {
  try {
    const coords = parseLatLng(req.query.lat, req.query.lng);
    if (!coords) return bad(res, 400, 'lat and lng query parameters are required.');
    const radiusKm = Math.min(Math.max(Number(req.query.radiusKm) || DEFAULT_RADIUS_KM, 1), 200);
    const types = req.query.type
      ? String(req.query.type).split(',').filter((t) => RESPONDER_TYPES.includes(t))
      : undefined;

    const data = await findNearbyResponders({ ...coords, radiusKm, types });
    res.json({ success: true, radiusKm, total: data.length, data });
  } catch (err) {
    next(err);
  }
};

/* ─────────────────── responder / admin endpoints ─────────────────── */

/**
 * GET /api/feature2/sos/admin/requests?status=active|all|PENDING|...
 * Admin console list with counts per status.
 */
export const adminListSOS = async (req, res, next) => {
  try {
    const status = String(req.query.status || 'active');
    const filter = {};
    if (status === 'active') filter.status = { $in: ACTIVE_STATUSES };
    else if (SOS_STATUSES.includes(status)) filter.status = status;

    const [data, counts] = await Promise.all([
      SOSRequest.find(filter).sort({ createdAt: -1 }).limit(100).select('-locationHistory'),
      SOSRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
    ]);

    res.json({
      success: true,
      total: data.length,
      counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
      data
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/feature2/sos/:id/status  (admin)
 * Body: { status, note?, responderId? }
 */
export const adminUpdateStatus = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return bad(res, 400, 'Invalid SOS id.');
    const { status, note, responderId } = req.body || {};
    if (!SOS_STATUSES.includes(status)) return bad(res, 400, `status must be one of ${SOS_STATUSES.join(', ')}`);

    const sos = await SOSRequest.findById(req.params.id);
    if (!sos) return bad(res, 404, 'SOS request not found.');
    if (!TRANSITIONS[sos.status].includes(status)) {
      return bad(res, 400, `Cannot change status from ${sos.status} to ${status}.`);
    }

    if (responderId) {
      if (!isValidId(responderId)) return bad(res, 400, 'Invalid responderId.');
      const r = await EmergencyResponder.findById(responderId);
      if (!r) return bad(res, 404, 'Responder not found.');
      sos.assignedResponder = { responder: r._id, name: r.name, phone: r.phone };
    }

    sos.status = status;
    if (['RESOLVED', 'CANCELLED'].includes(status)) sos.resolvedAt = new Date();
    sos.timeline.push({
      status,
      note: typeof note === 'string' && note.trim() ? note.trim().slice(0, 300) : undefined,
      by: req.user.name
    });
    await sos.save();

    res.json({ success: true, message: `SOS marked ${status}.`, data: sos });
  } catch (err) {
    next(err);
  }
};

/** GET /api/feature2/sos/admin/responders — all responders (admin) */
export const adminListResponders = async (req, res, next) => {
  try {
    const data = await EmergencyResponder.find().sort({ type: 1, name: 1 });
    res.json({ success: true, total: data.length, data });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/feature2/sos/admin/responders  (admin)
 * Body: { name, type, phone, email?, area?, lat, lng }
 */
export const adminCreateResponder = async (req, res, next) => {
  try {
    const { name, type, phone, email, area } = req.body || {};
    const coords = parseLatLng(req.body?.lat, req.body?.lng);
    if (!name || !phone || !RESPONDER_TYPES.includes(type) || !coords) {
      return bad(res, 400, `name, phone, lat, lng and type (${RESPONDER_TYPES.join(', ')}) are required.`);
    }
    const r = await EmergencyResponder.create({
      name, type, phone, email, area,
      location: { type: 'Point', coordinates: [coords.lng, coords.lat] }
    });
    res.status(201).json({ success: true, message: 'Responder added.', data: r });
  } catch (err) {
    next(err);
  }
};

/** PATCH /api/feature2/sos/admin/responders/:rid  (admin) — e.g. { available: false } */
export const adminUpdateResponder = async (req, res, next) => {
  try {
    if (!isValidId(req.params.rid)) return bad(res, 400, 'Invalid responder id.');
    const allowed = ['name', 'phone', 'email', 'area', 'available'];
    const update = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
    const coords = parseLatLng(req.body?.lat, req.body?.lng);
    if (coords) update.location = { type: 'Point', coordinates: [coords.lng, coords.lat] };

    const r = await EmergencyResponder.findByIdAndUpdate(req.params.rid, update, { new: true, runValidators: true });
    if (!r) return bad(res, 404, 'Responder not found.');
    res.json({ success: true, message: 'Responder updated.', data: r });
  } catch (err) {
    next(err);
  }
};
