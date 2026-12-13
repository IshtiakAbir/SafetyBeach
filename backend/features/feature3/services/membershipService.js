import F3PremiumMembership from '../models/PremiumMembership.js';
import { getPlan } from './bookingConfig.js';

/**
 * Marks any of the user's memberships whose endDate has passed as 'expired'
 * and returns the currently active membership (or null).
 */
export const getActiveMembership = async (userId) => {
  if (!userId) return null;
  const now = new Date();

  await F3PremiumMembership.updateMany(
    { user: userId, status: 'active', endDate: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  return F3PremiumMembership.findOne({ user: userId, status: 'active', endDate: { $gt: now } })
    .sort({ endDate: -1 })
    .lean();
};

/** Convenience: returns { membership, plan } where plan is the PREMIUM_PLANS entry. */
export const getMembershipContext = async (userId) => {
  const membership = await getActiveMembership(userId);
  return { membership, plan: membership ? getPlan(membership.plan) : null };
};

/** Express middleware: requires an active premium membership, attaches req.membership & req.plan. */
export const requirePremium = async (req, res, next) => {
  try {
    const { membership, plan } = await getMembershipContext(req.user._id);
    if (!membership || !plan) {
      return res.status(403).json({
        success: false,
        code: 'PREMIUM_REQUIRED',
        message: 'This feature is available to SafetyBeach Premium members only. Upgrade to unlock it.'
      });
    }
    req.membership = membership;
    req.plan = plan;
    next();
  } catch (err) {
    next(err);
  }
};

export const daysRemaining = (membership) => {
  if (!membership) return 0;
  return Math.max(0, Math.ceil((new Date(membership.endDate).getTime() - Date.now()) / 86400000));
};
