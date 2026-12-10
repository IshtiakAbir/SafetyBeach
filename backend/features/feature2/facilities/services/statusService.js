import FacilityReport from '../models/FacilityReport.js';

/**
 * How a facility's status is decided
 * ----------------------------------
 * 1. STAFF (admin) can set the status directly. It wins immediately.
 * 2. TRAVELLERS report what they see. A report only changes the status when
 *    at least CONFIRM_THRESHOLD *different* travellers' latest reports agree
 *    within the last WINDOW_HOURS (one bad/joke report can't close a toilet).
 * 3. For STAFF_PRIORITY_MINUTES after a staff update, traveller reports are
 *    recorded but can't override it (shown as "unconfirmed report" instead).
 * 4. A single disagreeing report is kept as `pendingReport`, so travellers
 *    still see a warning like "1 traveller reported OUT OF SERVICE".
 * 5. A report that agrees with the current status re-confirms it
 *    (refreshes "last verified").
 * 6. Only reports made since the status last changed are counted, so old
 *    "out of service" reports can't re-close a facility after it was fixed.
 */
export const CONFIRM_THRESHOLD = 2;
export const WINDOW_HOURS = 6;
export const STAFF_PRIORITY_MINUTES = 60;
export const STALE_HOURS = 12;
export const REPORT_COOLDOWN_MINUTES = 10;
const MAX_HISTORY = 50;

const pushHistory = (facility, entry) => {
  facility.statusHistory.push(entry);
  if (facility.statusHistory.length > MAX_HISTORY) {
    facility.statusHistory = facility.statusHistory.slice(-MAX_HISTORY);
  }
};

/** Latest report per traveller since `since`, newest first. */
const latestReportsPerUser = async (facilityId, since) =>
  FacilityReport.aggregate([
    { $match: { facility: facilityId, createdAt: { $gte: since } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$user', status: { $first: '$status' }, issues: { $first: '$issues' }, at: { $first: '$createdAt' } } },
    { $sort: { at: -1 } }
  ]);

/**
 * Re-evaluate a facility after a traveller report. Mutates and saves `facility`.
 * Returns { changed, confirmed, pending, agreeing }.
 */
export const applyTravellerReports = async (facility, reporterName) => {
  const now = Date.now();
  const windowStart = new Date(now - WINDOW_HOURS * 3600 * 1000);
  const changedAt = facility.statusChangedAt || facility.lastStaffUpdateAt;
  const since = changedAt && changedAt > windowStart ? changedAt : windowStart;
  const latest = await latestReportsPerUser(facility._id, since);
  if (!latest.length) return { changed: false, confirmed: false, pending: false, agreeing: 0 };

  const claim = latest[0].status; // what the newest report says
  const agreeing = latest.filter((r) => r.status === claim);
  const issues = [...new Set(agreeing.flatMap((r) => r.issues || []))];
  const staffLocked = facility.statusSource === 'STAFF' && facility.lastStaffUpdateAt &&
    now - facility.lastStaffUpdateAt.getTime() < STAFF_PRIORITY_MINUTES * 60 * 1000;

  let result;
  if (claim === facility.status) {
    // Confirmation of the current status
    facility.statusUpdatedAt = new Date();
    if (claim !== 'AVAILABLE' && issues.length) facility.activeIssues = [...new Set([...facility.activeIssues, ...issues])];
    facility.pendingReport = undefined;
    result = { changed: false, confirmed: true, pending: false, agreeing: agreeing.length };
  } else if (agreeing.length >= CONFIRM_THRESHOLD && !staffLocked) {
    // Enough travellers agree → change status
    facility.status = claim;
    facility.statusSource = 'TRAVELLERS';
    facility.statusUpdatedAt = new Date();
    facility.statusChangedAt = new Date();
    facility.activeIssues = claim === 'AVAILABLE' ? [] : issues;
    facility.statusNote = undefined; // the card already says "updated … by travellers"
    facility.pendingReport = undefined;
    pushHistory(facility, { status: claim, source: 'TRAVELLERS', note: `${agreeing.length} travellers agreed`, by: reporterName });
    result = { changed: true, confirmed: true, pending: false, agreeing: agreeing.length };
  } else {
    // Not enough agreement yet → show as an unconfirmed report
    facility.pendingReport = { status: claim, count: agreeing.length, at: new Date() };
    result = { changed: false, confirmed: false, pending: true, agreeing: agreeing.length };
  }

  await facility.save();
  return result;
};

/** Staff/admin sets the official status. Mutates and saves `facility`. */
export const applyStaffStatus = async (facility, { status, note, issues }, staffName) => {
  facility.status = status;
  facility.statusSource = 'STAFF';
  facility.statusNote = note || undefined;
  facility.activeIssues = status === 'AVAILABLE' ? [] : issues || facility.activeIssues;
  facility.statusUpdatedAt = new Date();
  facility.lastStaffUpdateAt = new Date();
  facility.statusChangedAt = new Date();
  facility.pendingReport = undefined;
  pushHistory(facility, { status, source: 'STAFF', note, by: staffName });
  await facility.save();
  return facility;
};

/* ─────────────── opening hours (Bangladesh time, UTC+6, no DST) ─────────────── */

const DHAKA_OFFSET_MIN = 6 * 60;
const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return h * 60 + m;
};

export const dhakaMinutesNow = (date = new Date()) =>
  (date.getUTCHours() * 60 + date.getUTCMinutes() + DHAKA_OFFSET_MIN) % (24 * 60);

/** Is the facility within its opening hours right now? Handles overnight hours (e.g. 18:00–02:00). */
export const isOpenNow = (f, date = new Date()) => {
  if (f.is24Hours) return true;
  const now = dhakaMinutesNow(date);
  const open = toMinutes(f.opensAt);
  const close = toMinutes(f.closesAt);
  return open <= close ? now >= open && now < close : now >= open || now < close;
};

/** Add computed, display-ready fields. */
export const presentFacility = (f, extra = {}) => {
  const obj = typeof f.toObject === 'function' ? f.toObject() : { ...f };
  const updated = obj.statusUpdatedAt ? new Date(obj.statusUpdatedAt).getTime() : 0;
  const ageMin = updated ? Math.round((Date.now() - updated) / 60000) : null;
  obj.openNow = isOpenNow(obj);
  obj.minutesSinceUpdate = ageMin;
  obj.isStale = ageMin == null || ageMin > STALE_HOURS * 60;
  // "Usable now" = available or limited, and inside opening hours
  obj.usableNow = obj.openNow && ['AVAILABLE', 'LIMITED'].includes(obj.status);
  if (obj.statusHistory) obj.statusHistory = obj.statusHistory.slice(-10).reverse();
  return { ...obj, ...extra };
};
