import mongoose from 'mongoose';
import Location from '../../../../models/Location.js';
import TourismService, { SERVICE_TYPES } from '../models/TourismService.js';
import Review, {
  TARGET_TYPES, TARGET_CATEGORIES, TRAVELLER_TYPES, ASPECTS, REVIEW_STATUSES, AUTO_HIDE_REPORTS
} from '../models/Review.js';
import RatingSummary from '../models/RatingSummary.js';
import { resolveTarget, recomputeSummary, getSummaryMap, EMPTY_SUMMARY } from '../services/ratingService.js';

/* ─────────────────────────── helpers ─────────────────────────── */

const bad = (res, code, message, extra = {}) => res.status(code).json({ success: false, message, ...extra });
const isId = (id) => mongoose.Types.ObjectId.isValid(id);
const isAdmin = (u) => u?.role === 'admin';
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  recent: { createdAt: -1 },
  helpful: { helpfulCount: -1, createdAt: -1 },
  highest: { rating: -1, createdAt: -1 },
  lowest: { rating: 1, createdAt: -1 }
};

/** Pick and validate the user-editable fields from a request body. */
const readReviewInput = (body = {}, { partial = false } = {}) => {
  const out = {};
  const errors = [];

  if (body.rating !== undefined || !partial) {
    const r = Number(body.rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) errors.push('Overall rating must be a whole number from 1 to 5.');
    else out.rating = r;
  }
  if (body.comment !== undefined || !partial) {
    const c = typeof body.comment === 'string' ? body.comment.trim() : '';
    if (c.length < 10) errors.push('Review must be at least 10 characters.');
    else if (c.length > 1500) errors.push('Review cannot exceed 1500 characters.');
    else out.comment = c;
  }
  if (body.title !== undefined) out.title = String(body.title).trim().slice(0, 100);
  if (body.aspects && typeof body.aspects === 'object') {
    out.aspects = {};
    ASPECTS.forEach((a) => {
      const v = Number(body.aspects[a]);
      if (Number.isInteger(v) && v >= 1 && v <= 5) out.aspects[a] = v;
    });
  }
  if (body.travellerType !== undefined) {
    if (body.travellerType && !TRAVELLER_TYPES.includes(body.travellerType)) errors.push('Invalid traveller type.');
    else out.travellerType = body.travellerType || undefined;
  }
  if (body.visitDate !== undefined && body.visitDate !== '' && body.visitDate !== null) {
    const d = new Date(body.visitDate);
    if (Number.isNaN(d.getTime())) errors.push('Invalid visit date.');
    else if (d.getTime() > Date.now() + 24 * 3600 * 1000) errors.push('Visit date cannot be in the future.');
    else out.visitDate = d;
  }
  return { out, errors };
};

/** Shape a review for the client: hide internal arrays, add per-user flags. */
const present = (r, user) => {
  const obj = typeof r.toObject === 'function' ? r.toObject() : { ...r };
  const uid = user?._id?.toString();
  obj.isMine = obj.user?.toString() === uid;
  obj.markedHelpful = Array.isArray(obj.helpfulBy) ? obj.helpfulBy.some((x) => x.toString() === uid) : false;
  obj.reportedByMe = Array.isArray(obj.reports) ? obj.reports.some((x) => x.user?.toString() === uid) : false;
  delete obj.helpfulBy;
  delete obj.reports;
  return obj;
};

/* ─────────────────────────── browse targets ─────────────────────────── */

/**
 * GET /api/feature2/reviews/targets?category=Hotel&q=sea&sort=top|name|most
 * Everything that can be reviewed (shared locations + tourism services) with rating summaries.
 */
export const listTargets = async (req, res, next) => {
  try {
    const { category, q, sort = 'top' } = req.query;
    if (category && !TARGET_CATEGORIES.includes(category)) return bad(res, 400, 'Invalid category.');
    const nameFilter = q ? { name: { $regex: escapeRegex(String(q).slice(0, 60)), $options: 'i' } } : {};

    const wantLocations = !category || category !== 'Tourism Service';
    const wantServices = !category || category === 'Tourism Service';

    const [locs, services] = await Promise.all([
      wantLocations
        ? Location.find({ isActive: true, ...(category ? { category } : {}), ...nameFilter },
          { name: 1, category: 1, shortDescription: 1, coverImage: 1, district: 1, address: 1 }).lean()
        : [],
      wantServices
        ? TourismService.find({ isActive: true, ...nameFilter }, { name: 1, shortDescription: 1, area: 1, serviceType: 1, priceRange: 1, coverImage: 1 }).lean()
        : []
    ]);

    const items = [
      ...locs.map((l) => ({
        targetType: 'Location', _id: l._id, name: l.name, category: l.category,
        shortDescription: l.shortDescription, coverImage: l.coverImage, area: l.address || l.district
      })),
      ...services.map((s) => ({
        targetType: 'Service', _id: s._id, name: s.name, category: 'Tourism Service', serviceType: s.serviceType,
        shortDescription: s.shortDescription, area: s.area, priceRange: s.priceRange, coverImage: s.coverImage
      }))
    ];

    const map = await getSummaryMap(items.map((i) => i._id));
    items.forEach((i) => { i.rating = map.get(String(i._id)) || EMPTY_SUMMARY; });

    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'most') items.sort((a, b) => b.rating.count - a.rating.count || b.rating.weighted - a.rating.weighted);
    else items.sort((a, b) => b.rating.weighted - a.rating.weighted || b.rating.count - a.rating.count || a.name.localeCompare(b.name));

    res.json({ success: true, total: items.length, data: items });
  } catch (err) { next(err); }
};

/** GET /api/feature2/reviews/top?category=Hotel&limit=5 — best-rated by Bayesian score */
export const topRated = async (req, res, next) => {
  try {
    const { category } = req.query;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);
    const filter = { count: { $gt: 0 } };
    if (category) {
      if (!TARGET_CATEGORIES.includes(category)) return bad(res, 400, 'Invalid category.');
      filter.targetCategory = category;
    }
    const data = await RatingSummary.find(filter).sort({ weighted: -1, count: -1 }).limit(limit).lean();
    res.json({ success: true, total: data.length, data });
  } catch (err) { next(err); }
};

/* ─────────────────────────── reviews of a target ─────────────────────────── */

/**
 * GET /api/feature2/reviews/target/:targetType/:targetId?sort=recent&rating=5&page=1&limit=10
 * Summary + paginated published reviews + the caller's own review.
 */
export const getTargetReviews = async (req, res, next) => {
  try {
    const { targetType, targetId } = req.params;
    if (!TARGET_TYPES.includes(targetType)) return bad(res, 400, `targetType must be ${TARGET_TYPES.join(' or ')}.`);
    const target = await resolveTarget(targetType, targetId);
    if (!target) return bad(res, 404, 'Place or service not found.');

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const sort = SORTS[req.query.sort] || SORTS.recent;
    const filter = { target: target._id, status: 'PUBLISHED' };
    const star = parseInt(req.query.rating, 10);
    if (star >= 1 && star <= 5) filter.rating = star;

    const [reviews, total, summary, mine] = await Promise.all([
      Review.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).select('+helpfulBy +reports'),
      Review.countDocuments(filter),
      RatingSummary.findOne({ target: target._id }).lean(),
      Review.findOne({ user: req.user._id, target: target._id })
    ]);

    res.json({
      success: true,
      target: { ...target, targetType },
      summary: summary || { ...EMPTY_SUMMARY, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, aspects: {} },
      myReview: mine ? present(mine, req.user) : null,
      page, limit, total, pages: Math.ceil(total / limit),
      data: reviews.map((r) => present(r, req.user))
    });
  } catch (err) { next(err); }
};

/** GET /api/feature2/reviews/my — the caller's reviews */
export const myReviews = async (req, res, next) => {
  try {
    const data = await Review.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(100);
    res.json({ success: true, total: data.length, data: data.map((r) => present(r, req.user)) });
  } catch (err) { next(err); }
};

/* ─────────────────────────── write ─────────────────────────── */

/**
 * POST /api/feature2/reviews
 * Body: { targetType, targetId, rating, comment, title?, aspects?, visitDate?, travellerType? }
 */
export const createReview = async (req, res, next) => {
  try {
    const { targetType, targetId } = req.body || {};
    if (!TARGET_TYPES.includes(targetType)) return bad(res, 400, `targetType must be ${TARGET_TYPES.join(' or ')}.`);
    const target = await resolveTarget(targetType, targetId);
    if (!target) return bad(res, 404, 'Place or service not found.');

    const { out, errors } = readReviewInput(req.body);
    if (errors.length) return bad(res, 400, errors[0], { errors });

    const existing = await Review.findOne({ user: req.user._id, target: target._id });
    if (existing) {
      return bad(res, 409, 'You have already reviewed this. Edit your existing review instead.', { data: present(existing, req.user) });
    }

    const review = await Review.create({
      ...out,
      user: req.user._id,
      userName: req.user.name,
      targetType,
      target: target._id,
      targetName: target.name,
      targetCategory: target.category
    });

    const summary = await recomputeSummary(targetType, target._id, target);
    res.status(201).json({ success: true, message: 'Thanks! Your review has been published.', data: present(review, req.user), summary });
  } catch (err) {
    if (err?.code === 11000) return bad(res, 409, 'You have already reviewed this.');
    next(err);
  }
};

/** PATCH /api/feature2/reviews/:id — edit own review */
export const updateReview = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid review id.');
    const review = await Review.findById(req.params.id);
    if (!review) return bad(res, 404, 'Review not found.');
    if (review.user.toString() !== req.user._id.toString()) return bad(res, 403, 'You can only edit your own review.');

    const { out, errors } = readReviewInput(req.body, { partial: true });
    if (errors.length) return bad(res, 400, errors[0], { errors });
    if (!Object.keys(out).length) return bad(res, 400, 'Nothing to update.');

    Object.assign(review, out);
    if (out.aspects) review.markModified('aspects');
    review.edited = true;
    await review.save();

    const summary = await recomputeSummary(review.targetType, review.target, { name: review.targetName, category: review.targetCategory });
    res.json({ success: true, message: 'Review updated.', data: present(review, req.user), summary });
  } catch (err) { next(err); }
};

/** DELETE /api/feature2/reviews/:id — own review, or any review for admin */
export const deleteReview = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid review id.');
    const review = await Review.findById(req.params.id);
    if (!review) return bad(res, 404, 'Review not found.');
    if (review.user.toString() !== req.user._id.toString() && !isAdmin(req.user)) {
      return bad(res, 403, 'You can only delete your own review.');
    }
    await review.deleteOne();
    const summary = await recomputeSummary(review.targetType, review.target);
    res.json({ success: true, message: 'Review deleted.', summary });
  } catch (err) { next(err); }
};

/** POST /api/feature2/reviews/:id/helpful — toggle "helpful" vote (not on own review) */
export const toggleHelpful = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid review id.');
    const review = await Review.findById(req.params.id).select('+helpfulBy');
    if (!review || review.status !== 'PUBLISHED') return bad(res, 404, 'Review not found.');
    if (review.user.toString() === req.user._id.toString()) return bad(res, 400, "You can't vote on your own review.");

    const uid = req.user._id;
    const already = review.helpfulBy.some((x) => x.equals(uid));
    const updated = await Review.findByIdAndUpdate(
      review._id,
      already ? { $pull: { helpfulBy: uid }, $inc: { helpfulCount: -1 } } : { $addToSet: { helpfulBy: uid }, $inc: { helpfulCount: 1 } },
      { new: true }
    );
    res.json({ success: true, markedHelpful: !already, helpfulCount: Math.max(updated.helpfulCount, 0) });
  } catch (err) { next(err); }
};

/** POST /api/feature2/reviews/:id/report — { reason } ; auto-hidden after 3 reports */
export const reportReview = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid review id.');
    const review = await Review.findById(req.params.id).select('+reports');
    if (!review) return bad(res, 404, 'Review not found.');
    if (review.user.toString() === req.user._id.toString()) return bad(res, 400, "You can't report your own review.");
    if (review.reports.some((r) => r.user.equals(req.user._id))) return bad(res, 409, 'You have already reported this review.');

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 200) : '';
    review.reports.push({ user: req.user._id, reason: reason || 'Inappropriate' });
    review.reportCount = review.reports.length;
    let hidden = false;
    if (review.reportCount >= AUTO_HIDE_REPORTS && review.status === 'PUBLISHED') {
      review.status = 'HIDDEN';
      hidden = true;
    }
    await review.save();
    if (hidden) await recomputeSummary(review.targetType, review.target);
    res.json({ success: true, message: 'Thanks — a moderator will review it.', hidden });
  } catch (err) { next(err); }
};

/* ─────────────────────────── moderation (admin) ─────────────────────────── */

/** GET /api/feature2/reviews/admin/reported — reviews with reports or hidden */
export const adminReported = async (req, res, next) => {
  try {
    const data = await Review.find({ $or: [{ reportCount: { $gt: 0 } }, { status: 'HIDDEN' }] })
      .select('+reports')
      .sort({ reportCount: -1, updatedAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, total: data.length, data });
  } catch (err) { next(err); }
};

/** PATCH /api/feature2/reviews/:id/moderate — { status: 'PUBLISHED' | 'HIDDEN', clearReports? } */
export const adminModerate = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return bad(res, 400, 'Invalid review id.');
    const { status, clearReports } = req.body || {};
    if (!REVIEW_STATUSES.includes(status)) return bad(res, 400, `status must be ${REVIEW_STATUSES.join(' or ')}.`);
    const update = { status };
    if (clearReports) Object.assign(update, { reports: [], reportCount: 0 });
    const review = await Review.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!review) return bad(res, 404, 'Review not found.');
    await recomputeSummary(review.targetType, review.target, { name: review.targetName, category: review.targetCategory });
    res.json({ success: true, message: `Review ${status.toLowerCase()}.`, data: review });
  } catch (err) { next(err); }
};

/* ─────────────────────────── tourism services ─────────────────────────── */

/** GET /api/feature2/reviews/services?serviceType=BOAT_SERVICE — list tourism services */
export const listServices = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.serviceType) {
      if (!SERVICE_TYPES.includes(req.query.serviceType)) return bad(res, 400, `serviceType must be one of ${SERVICE_TYPES.join(', ')}`);
      filter.serviceType = req.query.serviceType;
    }
    const data = await TourismService.find(filter).sort({ name: 1 }).lean();
    res.json({ success: true, total: data.length, data });
  } catch (err) { next(err); }
};

/** POST /api/feature2/reviews/services (admin) — { name, serviceType, shortDescription, area?, priceRange?, contactPhone? } */
export const createService = async (req, res, next) => {
  try {
    const { name, serviceType, shortDescription, area, priceRange, contactPhone } = req.body || {};
    if (!name || !shortDescription || !SERVICE_TYPES.includes(serviceType)) {
      return bad(res, 400, `name, shortDescription and serviceType (${SERVICE_TYPES.join(', ')}) are required.`);
    }
    const slug = String(name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
    const s = await TourismService.create({ name, slug, serviceType, shortDescription, area, priceRange, contactPhone });
    res.status(201).json({ success: true, message: 'Service added.', data: s });
  } catch (err) {
    if (err?.code === 11000) return bad(res, 409, 'A service with this name already exists.');
    next(err);
  }
};
