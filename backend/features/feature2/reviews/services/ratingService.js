import mongoose from 'mongoose';
import Location from '../../../../models/Location.js';
import TourismService from '../models/TourismService.js';
import Review, { ASPECTS } from '../models/Review.js';
import RatingSummary from '../models/RatingSummary.js';

/** Bayesian prior: a place needs several reviews before it can out-rank others. */
const PRIOR_MEAN = 3.5;
const PRIOR_WEIGHT = 3;

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Look up a reviewable target and return { _id, name, category } or null.
 * Location → its own category (Beach / Hotel / Restaurant / Tourist Attraction)
 * Service  → category "Tourism Service"
 */
export const resolveTarget = async (targetType, targetId) => {
  if (!mongoose.Types.ObjectId.isValid(targetId)) return null;
  if (targetType === 'Location') {
    const loc = await Location.findOne({ _id: targetId, isActive: true }, { name: 1, category: 1, coverImage: 1, shortDescription: 1, address: 1, district: 1 }).lean();
    return loc ? {
      _id: loc._id, name: loc.name, category: loc.category,
      coverImage: loc.coverImage, shortDescription: loc.shortDescription, area: loc.address || loc.district
    } : null;
  }
  if (targetType === 'Service') {
    const s = await TourismService.findOne({ _id: targetId, isActive: true }, { name: 1, coverImage: 1, shortDescription: 1, area: 1, priceRange: 1 }).lean();
    return s ? {
      _id: s._id, name: s.name, category: 'Tourism Service',
      coverImage: s.coverImage, shortDescription: s.shortDescription, area: s.area, priceRange: s.priceRange
    } : null;
  }
  return null;
};

/**
 * Recompute the cached summary for one target with a single aggregation
 * over its PUBLISHED reviews. Deletes the summary when no reviews remain.
 */
export const recomputeSummary = async (targetType, targetId, meta = {}) => {
  const target = new mongoose.Types.ObjectId(String(targetId));
  const aspectAvg = Object.fromEntries(ASPECTS.map((a) => [a, { $avg: `$aspects.${a}` }]));

  const [agg] = await Review.aggregate([
    { $match: { target, status: 'PUBLISHED' } },
    {
      $group: {
        _id: '$target',
        count: { $sum: 1 },
        sum: { $sum: '$rating' },
        average: { $avg: '$rating' },
        r1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        r2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        r3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        r4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        r5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        lastReviewAt: { $max: '$createdAt' },
        ...aspectAvg
      }
    }
  ]);

  if (!agg) {
    await RatingSummary.deleteOne({ target });
    return null;
  }

  const aspects = {};
  ASPECTS.forEach((a) => { if (agg[a] != null) aspects[a] = round1(agg[a]); });

  return RatingSummary.findOneAndUpdate(
    { target },
    {
      $set: {
        targetType,
        target,
        ...(meta.name && { targetName: meta.name }),
        ...(meta.category && { targetCategory: meta.category }),
        count: agg.count,
        average: round1(agg.average),
        weighted: Math.round(((PRIOR_MEAN * PRIOR_WEIGHT + agg.sum) / (PRIOR_WEIGHT + agg.count)) * 1000) / 1000,
        distribution: { 1: agg.r1, 2: agg.r2, 3: agg.r3, 4: agg.r4, 5: agg.r5 },
        aspects,
        lastReviewAt: agg.lastReviewAt
      }
    },
    { upsert: true, new: true }
  ).lean();
};

/** Bulk-load summaries for many targets → Map(idString → {average,count,weighted}). */
export const getSummaryMap = async (ids = []) => {
  if (!ids.length) return new Map();
  const docs = await RatingSummary.find(
    { target: { $in: ids } },
    { target: 1, average: 1, count: 1, weighted: 1 }
  ).lean();
  return new Map(docs.map((d) => [String(d.target), { average: d.average, count: d.count, weighted: d.weighted }]));
};

export const EMPTY_SUMMARY = { average: 0, count: 0, weighted: PRIOR_MEAN };
