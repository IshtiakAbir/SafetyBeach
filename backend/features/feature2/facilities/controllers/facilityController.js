import mongoose from 'mongoose';
import Location from '../../../../models/Location.js';
import BeachFacility, {
  FACILITY_TYPES, FACILITY_STATUSES, REPORTABLE_STATUSES, ISSUE_TYPES, GENDERS
} from '../models/BeachFacility.js';
import FacilityReport from '../models/FacilityReport.js';
import {
  applyTravellerReports, applyStaffStatus, presentFacility, isOpenNow,
  REPORT_COOLDOWN_MINUTES, CONFIRM_THRESHOLD
} from '../services/statusService.js';
import { parseLatLng, haversineKm } from '../../sos/services/geoUtils.js';
import { getSummaryMap, EMPTY_SUMMARY } from '../../reviews/services/ratingService.js';

const bad = (res, code, message, extra = {}) => res.status(code).json({ success: false, message, ...extra });
const isId = (id) => mongoose.Types.ObjectId.isValid(id);
const round2 = (n) => Math.round(n * 100) / 100;
const STATUS_ORDER = { AVAILABLE: 0, LIMITED: 1, UNKNOWN: 2, OUT_OF_SERVICE: 3 };

/* ─────────────────────────── traveller: browse ─────────────────────────── */

/**
 * GET /api/feature2/facilities/beaches
 * Beaches that have facilities, with per-type availability counts (one aggregation)
 * and the beach's rating from Module 4.
 */
export const listBeaches = async (req, res, next) => {
  try {
    const agg = await BeachFacility.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: { beachSlug: '$beachSlug', type: '$type' },
          beach: { $first: '$beach' },
          beachName: { $first: '$beachName' },
          total: { $sum: 1 },
          available: { $sum: { $cond: [{ $eq: ['$status', 'AVAILABLE'] }, 1, 0] } },
          limited: { $sum: { $cond: [{ $eq: ['$status', 'LIMITED'] }, 1, 0] } },
          outOfService: { $sum: { $cond: [{ $eq: ['$status', 'OUT_OF_SERVICE'] }, 1, 0] } },
          unknown: { $sum: { $cond: [{ $eq: ['$status', 'UNKNOWN'] }, 1, 0] } }
        }
      },
      {
        $group: {
          _id: '$_id.beachSlug',
          beach: { $first: '$beach' },
          beachName: { $first: '$beachName' },
          total: { $sum: '$total' },
          available: { $sum: '$available' },
          limited: { $sum: '$limited' },
          outOfService: { $sum: '$outOfService' },
          unknown: { $sum: '$unknown' },
          byType: { $push: { type: '$_id.type', total: '$total', available: '$available', limited: '$limited', outOfService: '$outOfService', unknown: '$unknown' } }
        }
      },
      { $sort: { beachName: 1 } }
    ]);

    const beachIds = agg.map((b) => b.beach).filter(Boolean);
    const [locs, ratings] = await Promise.all([
      Location.find({ _id: { $in: beachIds } }, { name: 1, latitude: 1, longitude: 1, shortDescription: 1, coverImage: 1 }).lean(),
      getSummaryMap(beachIds)
    ]);
    const locMap = new Map(locs.map((l) => [String(l._id), l]));

    const data = agg.map((b) => {
      const loc = b.beach ? locMap.get(String(b.beach)) : null;
      return {
        beachSlug: b._id,
        beachId: b.beach || null,
        name: loc?.name || b.beachName,
        latitude: loc?.latitude,
        longitude: loc?.longitude,
        coverImage: loc?.coverImage || '',
        shortDescription: loc?.shortDescription || '',
        rating: (b.beach && ratings.get(String(b.beach))) || EMPTY_SUMMARY,
        counts: { total: b.total, available: b.available, limited: b.limited, outOfService: b.outOfService, unknown: b.unknown },
        byType: Object.fromEntries(FACILITY_TYPES.map((t) => {
          const x = b.byType.find((y) => y.type === t);
          return [t, x ? { total: x.total, available: x.available, limited: x.limited, outOfService: x.outOfService, unknown: x.unknown } : { total: 0, available: 0, limited: 0, outOfService: 0, unknown: 0 }];
        }))
      };
    });

    res.json({ success: true, total: data.length, data });
  } catch (err) { next(err); }
};

/**
 * GET /api/feature2/facilities
 *   ?beach=<slug or locations _id>  &type=TOILET,SHOWER  &status=AVAILABLE,LIMITED
 *   &openNow=true &accessible=true &free=true
 *   &lat=..&lng=..&radiusKm=5   (sorts by distance when given)
 *   &sort=distance|status|name
 */
export const listFacilities = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    const { beach, type, status, sort } = req.query;

    if (beach) {
      if (isId(beach)) filter.beach = new mongoose.Types.ObjectId(beach);
      else filter.beachSlug = String(beach).toLowerCase();
    }
    if (type) {
      const types = String(type).split(',').filter((t) => FACILITY_TYPES.includes(t));
      if (!types.length) return bad(res, 400, `type must be one of ${FACILITY_TYPES.join(', ')}`);
      filter.type = { $in: types };
    }
    if (status) {
      const st = String(status).split(',').filter((s) => FACILITY_STATUSES.includes(s));
      if (!st.length) return bad(res, 400, `status must be one of ${FACILITY_STATUSES.join(', ')}`);
      filter.status = { $in: st };
    }
    if (req.query.accessible === 'true') filter.wheelchairAccessible = true;
    if (req.query.free === 'true') filter.fee = 0;

    const center = req.query.lat !== undefined ? parseLatLng(req.query.lat, req.query.lng) : null;
    if (req.query.lat !== undefined && !center) return bad(res, 400, 'Invalid lat/lng.');
    if (center) {
      const radiusKm = Math.min(Math.max(Number(req.query.radiusKm) || 5, 0.1), 100);
      filter.location = { $geoWithin: { $centerSphere: [[center.lng, center.lat], radiusKm / 6378.1] } };
    }

    const docs = await BeachFacility.find(filter).select('-statusHistory').lean();
    let data = docs.map((f) => presentFacility(f, center ? {
      distanceKm: round2(haversineKm(center.lat, center.lng, f.location.coordinates[1], f.location.coordinates[0]))
    } : {}));
    if (req.query.openNow === 'true') data = data.filter((f) => f.openNow);

    if (sort === 'name') data.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'status' || !center) {
      data.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || FACILITY_TYPES.indexOf(a.type) - FACILITY_TYPES.indexOf(b.type) || a.name.localeCompare(b.name));
    } else data.sort((a, b) => a.distanceKm - b.distanceKm);

    const counts = Object.fromEntries(FACILITY_STATUSES.map((s) => [s, data.filter((f) => f.status === s).length]));
    res.json({ success: true, total: data.length, counts, data });
  } catch (err) { next(err); }
};

/**
 * GET /api/feature2/facilities/nearest?lat=..&lng=..&type=TOILET
 * The nearest facility of each type that is usable right now (available/limited & open).
 */
export const nearestUsable = async (req, res, next) => {
  try {
    const center = parseLatLng(req.query.lat, req.query.lng);
    if (!center) return bad(res, 400, 'lat and lng are required.');
    const types = req.query.type ? String(req.query.type).split(',').filter((t) => FACILITY_TYPES.includes(t)) : FACILITY_TYPES;

    await BeachFacility.init(); // 2dsphere index must exist for $geoNear
    const docs = await BeachFacility.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [center.lng, center.lat] },
          distanceField: 'distanceMeters',
          maxDistance: 50 * 1000,
          spherical: true,
          query: { isActive: true, type: { $in: types }, status: { $in: ['AVAILABLE', 'LIMITED'] } }
        }
      },
      { $project: { statusHistory: 0 } }
    ]);

    const nearest = {};
    for (const d of docs) {
      if (nearest[d.type] || !isOpenNow(d)) continue;
      nearest[d.type] = presentFacility(d, { distanceKm: round2(d.distanceMeters / 1000) });
    }
    res.json({ success: true, data: types.map((t) => ({ type: t, facility: nearest[t] || null })) });
  } catch (err) { next(err); }
};

/** GET /api/feature2/facilities/:id — detail + recent reports + history */
export const getFacility = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid facility id.');
    const f = await BeachFacility.findOne({ _id: req.params.id, isActive: true });
    if (!f) return bad(res, 404, 'Facility not found.');
    const [reports, mine] = await Promise.all([
      FacilityReport.find({ facility: f._id }).sort({ createdAt: -1 }).limit(10).lean(),
      FacilityReport.findOne({ facility: f._id, user: req.user._id }).sort({ createdAt: -1 }).lean()
    ]);
    res.json({
      success: true,
      data: presentFacility(f),
      recentReports: reports.map((r) => ({ _id: r._id, userName: r.userName, status: r.status, issues: r.issues, note: r.note, applied: r.applied, createdAt: r.createdAt, isMine: String(r.user) === String(req.user._id) })),
      myLastReport: mine ? { status: mine.status, createdAt: mine.createdAt } : null
    });
  } catch (err) { next(err); }
};

/* ─────────────────────────── traveller: report ─────────────────────────── */

/**
 * POST /api/feature2/facilities/:id/report
 * Body: { status: 'AVAILABLE'|'LIMITED'|'OUT_OF_SERVICE', issues?: [...], note? }
 */
export const reportStatus = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid facility id.');
    const { status } = req.body || {};
    if (!REPORTABLE_STATUSES.includes(status)) return bad(res, 400, `status must be one of ${REPORTABLE_STATUSES.join(', ')}.`);
    const issues = Array.isArray(req.body.issues) ? [...new Set(req.body.issues.filter((i) => ISSUE_TYPES.includes(i)))] : [];
    if (status === 'OUT_OF_SERVICE' && !issues.length && !req.body.note) {
      return bad(res, 400, 'Please choose what is wrong (or add a short note) when reporting out of service.');
    }
    const note = typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 300) : undefined;

    const facility = await BeachFacility.findOne({ _id: req.params.id, isActive: true });
    if (!facility) return bad(res, 404, 'Facility not found.');

    const recent = await FacilityReport.findOne({
      facility: facility._id,
      user: req.user._id,
      createdAt: { $gte: new Date(Date.now() - REPORT_COOLDOWN_MINUTES * 60 * 1000) }
    });
    if (recent) {
      return bad(res, 429, `You reported this facility a few minutes ago. You can report again after ${REPORT_COOLDOWN_MINUTES} minutes.`);
    }

    const report = await FacilityReport.create({
      facility: facility._id,
      user: req.user._id,
      userName: req.user.name,
      status,
      issues: status === 'AVAILABLE' ? [] : issues,
      note
    });

    const result = await applyTravellerReports(facility, req.user.name);
    if (result.changed || result.confirmed) {
      report.applied = true;
      await report.save();
    }

    let message;
    if (result.changed) message = `Thanks! Status updated to ${status.replace(/_/g, ' ').toLowerCase()} — confirmed by ${result.agreeing} travellers.`;
    else if (result.confirmed) message = 'Thanks for confirming the current status!';
    else if (facility.statusSource === 'STAFF' && result.agreeing >= CONFIRM_THRESHOLD) message = 'Thanks! Staff updated this facility recently, so your report is shown as unconfirmed until staff review it.';
    else message = `Thanks! Your report is shown as unconfirmed until ${CONFIRM_THRESHOLD - result.agreeing} more traveller(s) agree.`;

    res.status(201).json({ success: true, message, result, data: presentFacility(facility) });
  } catch (err) { next(err); }
};

/** GET /api/feature2/facilities/my-reports — the caller's recent reports */
export const myReports = async (req, res, next) => {
  try {
    const reports = await FacilityReport.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30)
      .populate('facility', 'name type beachName status code').lean();
    res.json({ success: true, total: reports.length, data: reports });
  } catch (err) { next(err); }
};

/* ─────────────────────────── staff (admin) ─────────────────────────── */

/**
 * PATCH /api/feature2/facilities/:id/status  (admin)
 * Body: { status, note?, issues? } — official status, overrides traveller reports.
 */
export const setStatus = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid facility id.');
    const { status } = req.body || {};
    if (!FACILITY_STATUSES.includes(status)) return bad(res, 400, `status must be one of ${FACILITY_STATUSES.join(', ')}.`);
    const issues = Array.isArray(req.body.issues) ? req.body.issues.filter((i) => ISSUE_TYPES.includes(i)) : undefined;
    const note = typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 300) : undefined;

    const facility = await BeachFacility.findById(req.params.id);
    if (!facility) return bad(res, 404, 'Facility not found.');
    await applyStaffStatus(facility, { status, note, issues }, req.user.name);
    res.json({ success: true, message: `Status set to ${status.replace(/_/g, ' ').toLowerCase()}.`, data: presentFacility(facility) });
  } catch (err) { next(err); }
};

/** GET /api/feature2/facilities/admin/attention — facilities needing staff attention */
export const needsAttention = async (req, res, next) => {
  try {
    const docs = await BeachFacility.find({
      isActive: true,
      $or: [{ status: { $in: ['OUT_OF_SERVICE', 'LIMITED', 'UNKNOWN'] } }, { 'pendingReport.status': { $exists: true } }]
    }).select('-statusHistory').sort({ statusUpdatedAt: -1 }).lean();
    res.json({ success: true, total: docs.length, data: docs.map((d) => presentFacility(d)) });
  } catch (err) { next(err); }
};

const readFacilityInput = (b = {}) => {
  const out = {};
  ['name', 'landmark', 'managedBy', 'opensAt', 'closesAt'].forEach((k) => { if (typeof b[k] === 'string') out[k] = b[k].trim(); });
  if (b.type !== undefined) out.type = b.type;
  if (b.gender !== undefined) out.gender = GENDERS.includes(b.gender) ? b.gender : undefined;
  ['fee', 'capacity'].forEach((k) => { if (b[k] !== undefined && b[k] !== '') out[k] = Number(b[k]); });
  ['is24Hours', 'wheelchairAccessible', 'isActive'].forEach((k) => { if (typeof b[k] === 'boolean') out[k] = b[k]; });
  const c = parseLatLng(b.lat, b.lng);
  if (c) out.location = { type: 'Point', coordinates: [c.lng, c.lat] };
  return out;
};

/**
 * POST /api/feature2/facilities  (admin)
 * Body: { code, name, type, beachId, lat, lng, landmark?, opensAt?, closesAt?, is24Hours?, fee?, gender?, wheelchairAccessible?, status? }
 */
export const createFacility = async (req, res, next) => {
  try {
    const data = readFacilityInput(req.body);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!code || !data.name || !FACILITY_TYPES.includes(data.type) || !data.location) {
      return bad(res, 400, `code, name, lat, lng and type (${FACILITY_TYPES.join(', ')}) are required.`);
    }
    if (req.body.beachId) {
      if (!isId(req.body.beachId)) return bad(res, 400, 'Invalid beachId.');
      const loc = await Location.findOne({ _id: req.body.beachId, category: 'Beach' }, { name: 1, slug: 1 }).lean();
      if (!loc) return bad(res, 404, 'Beach not found.');
      Object.assign(data, { beach: loc._id, beachSlug: loc.slug, beachName: loc.name });
    }
    const status = FACILITY_STATUSES.includes(req.body.status) ? req.body.status : 'UNKNOWN';
    const f = await BeachFacility.create({
      ...data, code, status, statusSource: 'STAFF', statusUpdatedAt: new Date(), lastStaffUpdateAt: new Date(), statusChangedAt: new Date(),
      statusHistory: [{ status, source: 'STAFF', note: 'Facility added', by: req.user.name }]
    });
    res.status(201).json({ success: true, message: 'Facility added.', data: presentFacility(f) });
  } catch (err) {
    if (err?.code === 11000) return bad(res, 409, 'A facility with this code already exists.');
    next(err);
  }
};

/** PATCH /api/feature2/facilities/:id  (admin) — edit details ({ isActive:false } removes it) */
export const updateFacility = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid facility id.');
    const f = await BeachFacility.findByIdAndUpdate(req.params.id, readFacilityInput(req.body), { new: true, runValidators: true });
    if (!f) return bad(res, 404, 'Facility not found.');
    res.json({ success: true, message: 'Facility updated.', data: presentFacility(f) });
  } catch (err) { next(err); }
};
