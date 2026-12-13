import crypto from 'crypto';
import mongoose from 'mongoose';
import Location from '../../../models/Location.js';
import F3PremiumMembership from '../models/PremiumMembership.js';
import F3PremiumServiceRequest from '../models/PremiumServiceRequest.js';
import F3VehicleBooking from '../models/VehicleBooking.js';
import F3PremiumPayment from '../models/PremiumPayment.js';
import {
  BkashError,
  bkashMode,
  createPayment as bkashCreatePayment,
  executePayment as bkashExecutePayment,
  isBkashConfigured,
  queryPayment as bkashQueryPayment,
  refundPayment as bkashRefundPayment
} from '../services/bkashService.js';
import {
  CURRENCY,
  PREMIUM_PLANS,
  PREMIUM_SERVICES,
  RECOMMENDATION_INTERESTS,
  getPlan,
  planAllowsService
} from '../services/bookingConfig.js';
import { daysRemaining, getActiveMembership } from '../services/membershipService.js';
import { generateRecommendations } from '../services/recommendationService.js';
import { parsePickupDateTime } from '../services/fareService.js';

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;
const DECLINED_TEST_CARD = '4000000000000002';
const BUDGETS = ['budget', 'moderate', 'luxury'];
const STYLES = ['solo', 'couple', 'family', 'group'];

/* ───────────────────────────── helpers ───────────────────────────── */

const luhnValid = (digits) => {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
};

/**
 * SIMULATED payment gateway (no real money moves — course project).
 * Validates the payment details and returns a masked account + transaction id.
 * Full card numbers / PINs are NEVER stored.
 */
const processSimulatedPayment = ({ method, card = {}, wallet = {} }) => {
  if (method === 'card') {
    const number = String(card.number || '').replace(/\s|-/g, '');
    if (!/^\d{13,19}$/.test(number) || !luhnValid(number)) {
      return { ok: false, status: 400, message: 'Card number is invalid.' };
    }
    const match = /^(\d{2})\/(\d{2})$/.exec(String(card.expiry || '').trim());
    if (!match) return { ok: false, status: 400, message: 'Card expiry must be in MM/YY format.' };
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    const expiryEnd = new Date(year, month, 1); // first day of the month after expiry
    if (month < 1 || month > 12 || expiryEnd <= new Date()) {
      return { ok: false, status: 400, message: 'This card has expired.' };
    }
    if (!/^\d{3,4}$/.test(String(card.cvc || ''))) {
      return { ok: false, status: 400, message: 'CVC must be 3 or 4 digits.' };
    }
    if (!String(card.name || '').trim()) {
      return { ok: false, status: 400, message: 'Name on card is required.' };
    }
    if (number === DECLINED_TEST_CARD) {
      return { ok: false, status: 402, message: 'Payment declined by the card issuer. Try a different card.' };
    }
    return { ok: true, maskedAccount: `Card •••• ${number.slice(-4)}` };
  }

  if (method === 'bkash' || method === 'nagad') {
    const phone = String(wallet.phone || '').replace(/[\s-]/g, '');
    if (!BD_PHONE_REGEX.test(phone)) {
      return { ok: false, status: 400, message: `Enter a valid ${method === 'bkash' ? 'bKash' : 'Nagad'} account number.` };
    }
    if (!/^\d{4,5}$/.test(String(wallet.pin || ''))) {
      return { ok: false, status: 400, message: 'Wallet PIN must be 4 or 5 digits.' };
    }
    return { ok: true, maskedAccount: `${method === 'bkash' ? 'bKash' : 'Nagad'} ••••${phone.slice(-3)}` };
  }

  return { ok: false, status: 400, message: 'Choose a payment method: card, bKash or Nagad.' };
};

const sanitizePreferences = (prefs = {}) => {
  const out = {};
  if (Array.isArray(prefs.interests)) {
    out.interests = [...new Set(prefs.interests.map(String).filter((i) => RECOMMENDATION_INTERESTS.includes(i)))];
  }
  if (BUDGETS.includes(prefs.budget)) out.budget = prefs.budget;
  if (STYLES.includes(prefs.travelStyle)) out.travelStyle = prefs.travelStyle;
  return out;
};

const shapeMembership = (m) => {
  if (!m) return null;
  const plan = getPlan(m.plan);
  return {
    ...m,
    daysRemaining: daysRemaining(m),
    benefits: plan
      ? {
          hotelDiscountPct: plan.hotelDiscountPct,
          restaurantDiscountPct: plan.restaurantDiscountPct,
          vehicleDiscountPct: plan.vehicleDiscountPct,
          priorityBooking: true,
          aiRecommendations: true,
          freeCancellation: plan.tierRank >= PREMIUM_PLANS.voyager.tierRank,
          services: PREMIUM_SERVICES.filter((s) => planAllowsService(plan.id, s.id)).map((s) => s.id)
        }
      : null
  };
};

const buildDealCode = (planId, slug, userId) =>
  `SBP-${planId.slice(0, 3).toUpperCase()}-${String(slug || 'deal').replace(/-/g, '').slice(0, 5).toUpperCase()}-${String(userId).slice(-4).toUpperCase()}`;

/* ───────────────────────────── handlers ───────────────────────────── */

/**
 * GET /api/feature3/premium/plans
 * Public. Lists membership plans & the premium services catalogue.
 */
export const getPlans = async (req, res) => {
  res.status(200).json({
    success: true,
    currency: CURRENCY,
    data: Object.values(PREMIUM_PLANS),
    services: PREMIUM_SERVICES,
    interests: RECOMMENDATION_INTERESTS
  });
};

/**
 * GET /api/feature3/premium/me
 * Protected. Current membership + billing history + savings.
 */
export const getMyMembership = async (req, res, next) => {
  try {
    const active = await getActiveMembership(req.user._id);
    const [history, savingsAgg] = await Promise.all([
      F3PremiumMembership.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      F3VehicleBooking.aggregate([
        { $match: { user: req.user._id, status: { $ne: 'cancelled' } } },
        { $group: { _id: null, vehicleSavings: { $sum: '$fare.premiumDiscount' }, priorityBookings: { $sum: { $cond: ['$isPriority', 1, 0] } } } }
      ])
    ]);

    res.status(200).json({
      success: true,
      isPremium: Boolean(active),
      data: shapeMembership(active),
      history: history.map(({ payment, ...rest }) => ({
        ...rest,
        payment: {
          method: payment?.method,
          transactionId: payment?.transactionId,
          trxID: payment?.trxID,
          gatewayMode: payment?.gatewayMode,
          maskedAccount: payment?.maskedAccount,
          paidAt: payment?.paidAt
        }
      })),
      bkash: { configured: isBkashConfigured(), mode: bkashMode() },
      savings: {
        vehicleSavings: savingsAgg[0]?.vehicleSavings || 0,
        priorityBookings: savingsAgg[0]?.priorityBookings || 0,
        currency: CURRENCY
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Works out what a purchase costs right now (new / renewal / prorated upgrade).
 * Returns { error, status } on a disallowed change.
 */
const computePurchase = async (userId, plan) => {
  const current = await getActiveMembership(userId);
  const currentPlan = current ? getPlan(current.plan) : null;
  let creditApplied = 0;
  let action = 'purchased';

  if (current && currentPlan) {
    if (plan.tierRank < currentPlan.tierRank) {
      return {
        error: `You are on ${currentPlan.name}. You can switch to a lower plan after it ends on ${new Date(current.endDate).toDateString()}.`,
        status: 400
      };
    }
    if (plan.id === currentPlan.id) {
      action = 'renewed';
    } else {
      const totalMs = new Date(current.endDate).getTime() - new Date(current.startDate).getTime();
      const remainingMs = Math.max(0, new Date(current.endDate).getTime() - Date.now());
      const value = (current.pricePaid || 0) + (current.creditApplied || 0);
      creditApplied = totalMs > 0 ? Math.floor(value * (remainingMs / totalMs)) : 0;
      creditApplied = Math.min(creditApplied, plan.price);
      action = 'upgraded';
    }
  }
  return { current, currentPlan, action, creditApplied, amountDue: Math.max(0, plan.price - creditApplied) };
};

/**
 * Creates the membership document once payment has succeeded.
 * Dates are recalculated at activation time so a delayed bKash callback can't lose days.
 */
const activateMembership = async ({ userId, plan, creditApplied, amountPaid, payment, preferences, autoRenew }) => {
  const current = await getActiveMembership(userId);
  const startDate = new Date();
  let endDate = new Date(startDate.getTime() + plan.durationDays * 86400000);
  let action = 'purchased';
  if (current) {
    if (current.plan === plan.id) {
      endDate = new Date(new Date(current.endDate).getTime() + plan.durationDays * 86400000);
      action = 'renewed';
    } else {
      action = 'upgraded';
    }
  }

  const prefs = {
    interests: [],
    budget: 'moderate',
    travelStyle: 'couple',
    ...(current?.preferences || {}),
    ...sanitizePreferences(preferences)
  };

  const membership = await F3PremiumMembership.create({
    user: userId,
    plan: plan.id,
    planName: plan.name,
    status: 'active',
    startDate,
    endDate,
    autoRenew: Boolean(autoRenew),
    pricePaid: amountPaid,
    creditApplied,
    currency: CURRENCY,
    payment,
    preferences: prefs
  });

  if (current) {
    await F3PremiumMembership.updateOne({ _id: current._id }, { $set: { status: 'upgraded' } });
  }

  const messages = {
    purchased: `Welcome to SafetyBeach Premium ${plan.name}! Your benefits are active now.`,
    renewed: `${plan.name} renewed. Your membership now runs until ${endDate.toDateString()}.`,
    upgraded: `Upgraded to ${plan.name}!${creditApplied ? ` ৳${creditApplied} credit from your previous plan was applied.` : ''}`
  };
  return { membership, action, message: messages[action] };
};

const newTransactionId = () =>
  `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

/**
 * POST /api/feature3/premium/subscribe
 * Protected. Purchase with bKash, card or Nagad through the built-in simulated payment gateway
 * (no merchant keys needed — no real money moves). The optional real bKash gateway is at
 * POST /premium/bkash/checkout and only works with bKash-issued merchant keys.
 */
export const purchaseMembership = async (req, res, next) => {
  try {
    const { plan: planId, paymentMethod, card, wallet, preferences, autoRenew = true } = req.body || {};
    const plan = getPlan(planId);
    if (!plan) return res.status(400).json({ success: false, message: 'Please choose a valid membership plan.' });

    const quote = await computePurchase(req.user._id, plan);
    if (quote.error) return res.status(quote.status).json({ success: false, message: quote.error });

    const payment = processSimulatedPayment({ method: paymentMethod, card, wallet });
    if (!payment.ok) return res.status(payment.status).json({ success: false, message: payment.message });

    // bKash-style transaction ID (10 uppercase characters, e.g. "9C4F1A7B2E")
    const trxID = paymentMethod === 'bkash' ? crypto.randomBytes(5).toString('hex').toUpperCase() : newTransactionId();
    const paidAt = new Date();

    const result = await activateMembership({
      userId: req.user._id,
      plan,
      creditApplied: quote.creditApplied,
      amountPaid: quote.amountDue,
      preferences,
      autoRenew,
      payment: {
        method: paymentMethod,
        transactionId: trxID,
        trxID,
        maskedAccount: payment.maskedAccount,
        paidAt,
        gatewayMode: 'demo'
      }
    });

    const methodName = { bkash: 'bKash', nagad: 'Nagad', card: 'Card' }[paymentMethod] || 'Payment';
    res.status(201).json({
      success: true,
      action: result.action,
      message: `${methodName} payment successful — ৳${quote.amountDue} paid. ${result.message}`,
      receipt: {
        method: paymentMethod,
        methodName,
        amount: quote.amountDue,
        creditApplied: quote.creditApplied,
        trxID,
        maskedAccount: payment.maskedAccount,
        paidAt,
        planName: plan.name
      },
      data: shapeMembership(result.membership.toObject())
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/premium/bkash/checkout
 * Protected. Starts a REAL bKash Tokenized Checkout payment and returns the bKash payment page URL.
 */
export const createBkashCheckout = async (req, res, next) => {
  try {
    const { plan: planId, preferences, autoRenew = true } = req.body || {};
    const plan = getPlan(planId);
    if (!plan) return res.status(400).json({ success: false, message: 'Please choose a valid membership plan.' });

    const quote = await computePurchase(req.user._id, plan);
    if (quote.error) return res.status(quote.status).json({ success: false, message: quote.error });

    // Upgrade fully covered by credit → nothing to charge.
    if (quote.amountDue === 0) {
      const result = await activateMembership({
        userId: req.user._id,
        plan,
        creditApplied: quote.creditApplied,
        amountPaid: 0,
        preferences,
        autoRenew,
        payment: { method: 'bkash', transactionId: newTransactionId(), maskedAccount: 'Credit only', gatewayMode: bkashMode() }
      });
      return res.status(201).json({ success: true, paid: false, message: result.message, data: shapeMembership(result.membership.toObject()) });
    }

    if (!isBkashConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'BKASH_NOT_CONFIGURED',
        message:
          'bKash merchant keys are missing. Add BKASH_USERNAME, BKASH_PASSWORD, BKASH_APP_KEY and BKASH_APP_SECRET (issued by bKash) to backend/.env and restart the backend. Until then use Card (demo).'
      });
    }

    const invoiceNumber = `SBP${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const session = await F3PremiumPayment.create({
      user: req.user._id,
      plan: plan.id,
      amount: quote.amountDue,
      creditApplied: quote.creditApplied,
      action: quote.action,
      invoiceNumber,
      gatewayMode: bkashMode(),
      preferences: sanitizePreferences(preferences),
      autoRenew: Boolean(autoRenew)
    });

    try {
      const created = await bkashCreatePayment({
        amount: quote.amountDue,
        invoiceNumber,
        payerReference: req.user.email || String(req.user._id)
      });
      session.paymentID = created.paymentID;
      await session.save();
      return res.status(201).json({
        success: true,
        paid: true,
        amount: quote.amountDue,
        mode: bkashMode(),
        bkashURL: created.bkashURL,
        paymentID: created.paymentID
      });
    } catch (err) {
      session.status = 'failed';
      session.failureReason = err.message;
      await session.save();
      return res.status(502).json({ success: false, code: 'BKASH_ERROR', message: err.message });
    }
  } catch (error) {
    next(error);
  }
};

const redirectToClient = (res, params) => {
  const client = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const q = new URLSearchParams({ module: 'premium', ...params });
  return res.redirect(`${client}/dashboard/feature3?${q.toString()}`);
};

/**
 * GET /api/feature3/premium/bkash/callback?paymentID=...&status=success|failure|cancel
 * Public — bKash redirects the traveller's browser here after the bKash payment page.
 * Executes (captures) the payment, activates the membership, then redirects back to the app.
 */
export const bkashCallback = async (req, res) => {
  const { paymentID, status } = req.query;
  try {
    const session = paymentID ? await F3PremiumPayment.findOne({ paymentID: String(paymentID) }) : null;
    if (!session) return redirectToClient(res, { payment: 'failed', msg: 'Payment session not found.' });

    if (session.status === 'completed') {
      return redirectToClient(res, { payment: 'success', trx: session.trxID, amount: String(session.amount) });
    }
    if (session.status !== 'initiated') {
      return redirectToClient(res, { payment: session.status, msg: session.failureReason || 'Payment was not completed.' });
    }

    if (status !== 'success') {
      session.status = status === 'cancel' ? 'cancelled' : 'failed';
      session.failureReason = status === 'cancel' ? 'You cancelled the payment on bKash. No money was deducted.' : 'bKash reported the payment as failed. No money was deducted.';
      await session.save();
      return redirectToClient(res, { payment: session.status, msg: session.failureReason });
    }

    // Capture the money.
    let result;
    try {
      result = await bkashExecutePayment(session.paymentID);
    } catch (err) {
      // Execute can time out even though bKash completed it — always confirm with a status query.
      try {
        result = await bkashQueryPayment(session.paymentID);
      } catch {
        result = null;
      }
      if (!result) throw err;
    }

    if (result.transactionStatus !== 'Completed' || !result.trxID) {
      session.status = 'failed';
      session.failureReason = `bKash status: ${result.transactionStatus || result.statusMessage || 'unknown'}. No money was deducted.`;
      await session.save();
      return redirectToClient(res, { payment: 'failed', msg: session.failureReason });
    }

    const plan = getPlan(session.plan);
    const msisdn = String(result.customerMsisdn || '');
    const { membership } = await activateMembership({
      userId: session.user,
      plan,
      creditApplied: session.creditApplied,
      amountPaid: session.amount,
      preferences: session.preferences,
      autoRenew: session.autoRenew,
      payment: {
        method: 'bkash',
        transactionId: result.trxID,
        maskedAccount: msisdn ? `bKash ••••${msisdn.slice(-3)}` : 'bKash',
        paidAt: new Date(),
        gatewayMode: session.gatewayMode,
        paymentID: session.paymentID,
        trxID: result.trxID
      }
    });

    session.status = 'completed';
    session.trxID = result.trxID;
    session.customerMsisdn = msisdn ? `••••${msisdn.slice(-3)}` : '';
    session.membership = membership._id;
    session.completedAt = new Date();
    await session.save();

    return redirectToClient(res, { payment: 'success', trx: result.trxID, amount: String(session.amount) });
  } catch (err) {
    console.error('❌ [Feature 3 bKash callback]:', err.message);
    return redirectToClient(res, { payment: 'failed', msg: err instanceof BkashError ? err.message : 'Could not confirm the bKash payment.' });
  }
};

/**
 * PATCH /api/feature3/premium/me/preferences   (premium)
 */
export const updatePreferences = async (req, res, next) => {
  try {
    const prefs = sanitizePreferences(req.body || {});
    const update = {};
    for (const [k, v] of Object.entries(prefs)) update[`preferences.${k}`] = v;
    const updated = await F3PremiumMembership.findByIdAndUpdate(req.membership._id, { $set: update }, { new: true }).lean();
    res.status(200).json({ success: true, message: 'Travel preferences saved.', data: shapeMembership(updated) });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/feature3/premium/me/auto-renew   (premium)
 */
export const toggleAutoRenew = async (req, res, next) => {
  try {
    const updated = await F3PremiumMembership.findByIdAndUpdate(
      req.membership._id,
      { $set: { autoRenew: !req.membership.autoRenew } },
      { new: true }
    ).lean();
    res.status(200).json({
      success: true,
      message: updated.autoRenew ? 'Auto-renew turned on.' : 'Auto-renew turned off.',
      data: shapeMembership(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/premium/me/cancel   (premium)
 * Cancels the membership immediately and refunds the amount paid for it right away.
 * bKash payments are refunded to the customer's wallet through the bKash Refund API.
 */
export const cancelMembership = async (req, res, next) => {
  try {
    const membership = await F3PremiumMembership.findById(req.membership._id);
    const amount = membership.pricePaid || 0;
    let refund = { status: 'none', amount: 0, refundTrxID: '', refundedAt: null, note: 'Nothing to refund' };

    if (amount > 0) {
      const isRealBkash = membership.payment?.method === 'bkash' && membership.payment?.paymentID && membership.payment?.trxID;
      if (isRealBkash) {
        try {
          const r = await bkashRefundPayment({
            paymentID: membership.payment.paymentID,
            trxID: membership.payment.trxID,
            amount,
            sku: membership.plan,
            reason: 'SafetyBeach Premium cancelled by member'
          });
          if (r.transactionStatus && r.transactionStatus !== 'Completed') {
            throw new BkashError(`bKash refund status: ${r.transactionStatus}`, r);
          }
          refund = {
            status: 'refunded',
            amount: Number(r.amount) || amount,
            refundTrxID: r.refundTrxID || '',
            refundedAt: new Date(),
            note: `Refunded to bKash (${membership.payment.gatewayMode})`
          };
        } catch (err) {
          // Keep the membership active if the money could not be returned.
          return res.status(502).json({
            success: false,
            code: 'REFUND_FAILED',
            message: `Your membership was NOT cancelled because the bKash refund failed: ${err.message}. Please try again.`
          });
        }
      } else {
        refund = {
          status: 'refunded',
          amount,
          refundTrxID: `RFD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          refundedAt: new Date(),
          note: `Refunded to ${membership.payment?.maskedAccount || 'original payment method'}`
        };
      }
    }

    membership.status = 'cancelled';
    membership.autoRenew = false;
    membership.cancelledAt = new Date();
    membership.refund = refund;
    await membership.save();

    res.status(200).json({
      success: true,
      refund,
      message:
        refund.status === 'refunded'
          ? `Membership cancelled. ৳${refund.amount} has been refunded${refund.refundTrxID ? ` (refund ID ${refund.refundTrxID})` : ''}.`
          : 'Membership cancelled.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/premium/recommendations   (premium)
 * Personalized AI travel recommendations. Optional query overrides:
 * ?interests=beaches,food&budget=luxury&travelStyle=family
 */
export const getRecommendations = async (req, res, next) => {
  try {
    const active = await getActiveMembership(req.user._id);
    const overrides = sanitizePreferences({
      interests: req.query.interests ? String(req.query.interests).split(',') : undefined,
      budget: req.query.budget,
      travelStyle: req.query.travelStyle
    });
    const data = await generateRecommendations({
      userId: req.user._id,
      preferences: active?.preferences || {},
      overrides
    });

    if (!active) {
      // Free preview: live weather + top 2 picks. Day plan, full list and smart tips unlock with Premium.
      return res.status(200).json({
        success: true,
        preview: true,
        data: {
          ...data,
          topPicks: data.topPicks.slice(0, 2),
          lockedPicks: Math.max(0, data.topPicks.length - 2),
          dayPlan: [],
          lockedDayPlan: true,
          tips: data.tips.slice(0, 1)
        }
      });
    }
    res.status(200).json({ success: true, preview: false, data });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/premium/deals
 * Protected. Hotel & restaurant discounts. Non-members see a locked preview.
 */
export const getDeals = async (req, res, next) => {
  try {
    const membership = await getActiveMembership(req.user._id);
    const plan = membership ? getPlan(membership.plan) : null;
    const previewPlan = PREMIUM_PLANS.explorer;

    const filter = { isActive: true, category: { $in: ['Hotel', 'Restaurant'] } };
    if (['Hotel', 'Restaurant'].includes(req.query.category)) filter.category = req.query.category;

    const places = await Location.find(filter)
      .select('name slug category shortDescription coverImage address visitingInformation')
      .sort({ category: 1, name: 1 })
      .lean();

    const data = places.map((p) => {
      const pct = (plan || previewPlan)[p.category === 'Hotel' ? 'hotelDiscountPct' : 'restaurantDiscountPct'];
      return {
        id: p._id,
        name: p.name,
        slug: p.slug,
        category: p.category,
        shortDescription: p.shortDescription,
        coverImage: p.coverImage,
        address: p.address,
        discountPct: pct,
        locked: !plan,
        dealCode: plan ? buildDealCode(plan.id, p.slug, req.user._id) : null,
        validUntil: plan ? membership.endDate : null,
        terms:
          p.category === 'Hotel'
            ? 'Show the code at check-in. Valid on room tariff, not on taxes or add-ons.'
            : 'Show the code before ordering. Valid on food bill, dine-in only.'
      };
    });

    res.status(200).json({
      success: true,
      isPremium: Boolean(plan),
      plan: plan?.id || null,
      total: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/premium/services/requests   (premium)
 */
export const getServiceRequests = async (req, res, next) => {
  try {
    const requests = await F3PremiumServiceRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
    res.status(200).json({ success: true, total: requests.length, data: requests });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/premium/services/requests   (premium)
 * Request an additional premium travel service included in the member's plan.
 */
export const createServiceRequest = async (req, res, next) => {
  try {
    const { serviceId, preferredDate, preferredTime, location, guests = 1, notes = '' } = req.body || {};
    const service = PREMIUM_SERVICES.find((s) => s.id === serviceId);
    if (!service) return res.status(400).json({ success: false, message: 'Unknown premium service.' });

    if (!planAllowsService(req.plan.id, serviceId)) {
      const needed = PREMIUM_PLANS[service.minPlan];
      return res.status(403).json({
        success: false,
        code: 'PLAN_UPGRADE_REQUIRED',
        message: `${service.name} requires the ${needed.name} plan or higher. Upgrade to unlock it.`
      });
    }

    const when = parsePickupDateTime(preferredDate, preferredTime);
    if (!when || when.getTime() < Date.now() + 60 * 60000) {
      return res.status(400).json({ success: false, message: 'Choose a date & time at least 1 hour from now.' });
    }
    if (!String(location || '').trim()) {
      return res.status(400).json({ success: false, message: 'Please tell us where the service is needed.' });
    }
    const guestCount = parseInt(guests, 10);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 30) {
      return res.status(400).json({ success: false, message: 'Guests must be between 1 and 30.' });
    }

    const request = await F3PremiumServiceRequest.create({
      user: req.user._id,
      membership: req.membership._id,
      membershipPlan: req.plan.id,
      serviceId,
      serviceName: service.name,
      preferredDate,
      preferredTime,
      location: String(location).trim().slice(0, 160),
      guests: guestCount,
      notes: String(notes || '').trim().slice(0, 400),
      requestRef: `SB-PS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      status: 'confirmed' // included in plan → auto-confirmed
    });

    res.status(201).json({
      success: true,
      message: `${service.name} confirmed for ${preferredDate} at ${preferredTime}. Our concierge will call you.`,
      data: request
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/feature3/premium/services/requests/:id/cancel   (protected)
 */
export const cancelServiceRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid request ID.' });
    }
    const request = await F3PremiumServiceRequest.findById(id);
    if (!request) return res.status(404).json({ success: false, message: 'Service request not found.' });
    if (request.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    if (request.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'This request is already cancelled.' });
    }
    request.status = 'cancelled';
    await request.save();
    res.status(200).json({ success: true, message: 'Service request cancelled.', data: request });
  } catch (error) {
    next(error);
  }
};
