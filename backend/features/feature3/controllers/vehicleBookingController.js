import crypto from 'crypto';
import mongoose from 'mongoose';
import F3VehicleBooking from '../models/VehicleBooking.js';
import { loadAllUnifiedPoints, resolveEndpoint } from './travelCalculatorController.js';
import {
  BOOKING_RULES,
  DRIVER_POOL,
  PREMIUM_PLANS,
  PRIORITY_RESERVED_SLOTS,
  VEHICLE_TYPES
} from '../services/bookingConfig.js';
import {
  bdHour,
  computeFare,
  parsePickupDateTime,
  resolveRouteForVehicle,
  validateVehicleForRoute
} from '../services/fareService.js';
import { getMembershipContext } from '../services/membershipService.js';
import { formatDuration } from '../services/distanceService.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];
const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;

const buildSlotKey = (vehicleType, date, time) => `${vehicleType}|${date}|${time.slice(0, 2)}`;

const generateBookingRef = () => `SB-VB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

const pickDriver = (vehicleType, seed) => {
  const pool = DRIVER_POOL[vehicleType] || [];
  if (!pool.length) return null;
  const hash = [...String(seed)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return pool[hash % pool.length];
};

const toEndpoint = (pt) => ({
  pointId: pt.pointId || '',
  name: pt.name,
  category: pt.category || 'Point',
  address: pt.address || '',
  latitude: pt.latitude,
  longitude: pt.longitude
});

/**
 * Validates date/time against booking rules. Returns { pickupDateTime } or { error }.
 */
const validateSchedule = (date, time) => {
  const pickupDateTime = parsePickupDateTime(date, time);
  if (!pickupDateTime) {
    return { error: 'Please provide a valid pickup date (YYYY-MM-DD) and time (HH:mm).' };
  }
  const now = Date.now();
  if (pickupDateTime.getTime() < now + BOOKING_RULES.minLeadMinutes * 60000) {
    return { error: `Pickup time must be at least ${BOOKING_RULES.minLeadMinutes} minutes from now.` };
  }
  if (pickupDateTime.getTime() > now + BOOKING_RULES.maxAdvanceDays * 86400000) {
    return { error: `Bookings can only be made up to ${BOOKING_RULES.maxAdvanceDays} days in advance.` };
  }
  return { pickupDateTime };
};

/**
 * Seat availability for a vehicle type in a given hour slot.
 * Standard users can use `hourlyCapacity`; premium members also get the reserved priority slots.
 */
const getSlotAvailability = async (vehicleType, date, time, isPremium) => {
  const vt = VEHICLE_TYPES[vehicleType];
  const booked = await F3VehicleBooking.countDocuments({
    slotKey: buildSlotKey(vehicleType, date, time),
    status: { $in: ACTIVE_STATUSES }
  });
  const standardLeft = Math.max(0, vt.hourlyCapacity - booked);
  const totalCapacity = vt.hourlyCapacity + PRIORITY_RESERVED_SLOTS;
  const premiumLeft = Math.max(0, totalCapacity - booked);
  return {
    booked,
    standardCapacity: vt.hourlyCapacity,
    priorityReserved: PRIORITY_RESERVED_SLOTS,
    available: isPremium ? premiumLeft > 0 : standardLeft > 0,
    vehiclesLeft: isPremium ? premiumLeft : standardLeft,
    onlyPriorityLeft: standardLeft === 0 && premiumLeft > 0
  };
};

const DISPATCH = 'SafetyBeach Dispatch';

export const CANCELLATION_REASONS = [
  'Change of travel plans',
  'Booked by mistake',
  'Found another ride',
  'Wrong pickup time or location',
  'Driver is taking too long',
  'Weather or safety concerns'
];

/**
 * Simulated dispatch: a pending booking is confirmed by SafetyBeach Dispatch about
 * 30 seconds after it was placed, when the nearest available driver accepts it.
 * (Premium bookings are confirmed instantly at creation — priority booking.)
 */
const refreshBookingLifecycle = async (filter) => {
  const waitMs = BOOKING_RULES.standardAutoConfirmSeconds * 1000;
  const pending = await F3VehicleBooking.find({ ...filter, status: 'pending', createdAt: { $lte: new Date(Date.now() - waitMs) } });
  for (const booking of pending) {
    const driver = pickDriver(booking.vehicleType, booking.bookingRef);
    const confirmedAt = new Date(booking.createdAt.getTime() + waitMs);
    booking.status = 'confirmed';
    if (driver) booking.driver = { ...driver, assignedAt: confirmedAt };
    booking.statusHistory.push({
      status: 'confirmed',
      by: DISPATCH,
      note: driver
        ? `Nearest available ${booking.vehicleLabel} driver, ${driver.name} (${driver.vehiclePlate}), accepted your ride`
        : 'A driver accepted your ride',
      at: confirmedAt
    });
    await booking.save();
  }
};

/* ─────────────────────────────── Handlers ─────────────────────────────── */

/**
 * GET /api/feature3/vehicles/types
 * Public. Lists bookable vehicle types with pricing.
 */
export const getVehicleTypes = async (req, res) => {
  res.status(200).json({
    success: true,
    data: Object.values(VEHICLE_TYPES),
    rules: { ...BOOKING_RULES, priorityReservedSlots: PRIORITY_RESERVED_SLOTS }
  });
};

/**
 * GET /api/feature3/vehicles/locations
 * Public. Pickup/destination options (shared locations + coastal facility points).
 */
export const getBookingLocations = async (req, res, next) => {
  try {
    const points = await loadAllUnifiedPoints();
    res.status(200).json({ success: true, total: points.length, data: points });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/vehicles/quote
 * Protected. Returns real road route (OSRM external API) + fare quotes & availability
 * for every vehicle type valid on this route, including premium discounts.
 */
export const getFareQuote = async (req, res, next) => {
  try {
    const { pickupId, destinationId, pickupCoords, destinationCoords, date, time } = req.body || {};

    const [pickup, destination] = await Promise.all([
      resolveEndpoint(pickupId, pickupCoords, 'My Pickup Location'),
      resolveEndpoint(destinationId, destinationCoords, 'Destination')
    ]);
    if (!pickup || !destination) {
      return res.status(400).json({ success: false, message: 'Please choose a valid pickup location and destination.' });
    }
    if (pickup.pointId === destination.pointId && pickup.pointId !== 'custom_gps') {
      return res.status(400).json({ success: false, message: 'Pickup location and destination must be different.' });
    }

    const schedule = validateSchedule(date, time);
    if (schedule.error) return res.status(400).json({ success: false, message: schedule.error });

    const { membership, plan } = await getMembershipContext(req.user._id);
    const isPremium = Boolean(plan);
    const discountPct = plan?.vehicleDiscountPct || 0;
    const hour = bdHour(schedule.pickupDateTime);

    const routeCache = {};
    const quotes = [];
    for (const vt of Object.values(VEHICLE_TYPES)) {
      const check = validateVehicleForRoute(vt.id, pickup, destination);
      if (!check.ok) continue;
      const route = await resolveRouteForVehicle(vt.id, pickup, destination, routeCache);
      const fare = computeFare({ vehicleTypeId: vt.id, route, pickupHour: hour, discountPct });
      const availability = await getSlotAvailability(vt.id, date, time, isPremium);
      quotes.push({
        vehicleType: vt.id,
        label: vt.label,
        description: vt.description,
        seats: vt.seats,
        icon: vt.icon,
        route: { ...route, durationFormatted: formatDuration(route.durationMins) },
        fare,
        availability
      });
    }

    res.status(200).json({
      success: true,
      data: {
        pickup,
        destination,
        pickupDate: date,
        pickupTime: time,
        roadRoute: routeCache.road || null,
        externalApi: routeCache.road?.source === 'osrm' ? 'OSRM Routing API (live)' : 'Haversine fallback (OSRM unavailable)',
        isPremium,
        membershipPlan: membership?.plan || null,
        vehicleDiscountPct: discountPct,
        quotes
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/vehicles/bookings
 * Protected. Creates a vehicle booking (stored in MongoDB).
 */
export const createBooking = async (req, res, next) => {
  try {
    const {
      vehicleType,
      pickupId,
      destinationId,
      pickupCoords,
      destinationCoords,
      date,
      time,
      passengers = 1,
      contactPhone = '',
      notes = ''
    } = req.body || {};

    const vt = VEHICLE_TYPES[vehicleType];
    if (!vt) return res.status(400).json({ success: false, message: 'Please select a vehicle type.' });

    const [pickup, destination] = await Promise.all([
      resolveEndpoint(pickupId, pickupCoords, 'My Pickup Location'),
      resolveEndpoint(destinationId, destinationCoords, 'Destination')
    ]);
    if (!pickup || !destination) {
      return res.status(400).json({ success: false, message: 'Please choose a valid pickup location and destination.' });
    }
    if (pickup.pointId === destination.pointId && pickup.pointId !== 'custom_gps') {
      return res.status(400).json({ success: false, message: 'Pickup location and destination must be different.' });
    }

    const routeCheck = validateVehicleForRoute(vehicleType, pickup, destination);
    if (!routeCheck.ok) return res.status(400).json({ success: false, message: routeCheck.message });

    const schedule = validateSchedule(date, time);
    if (schedule.error) return res.status(400).json({ success: false, message: schedule.error });

    const pax = parseInt(passengers, 10);
    if (!Number.isInteger(pax) || pax < 1 || pax > vt.seats) {
      return res.status(400).json({ success: false, message: `${vt.label} carries 1 to ${vt.seats} passengers.` });
    }

    const cleanPhone = String(contactPhone).replace(/[\s-]/g, '');
    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Enter a valid Bangladeshi mobile number (e.g. 01712345678).' });
    }

    const { membership, plan } = await getMembershipContext(req.user._id);
    const isPremium = Boolean(plan);

    const availability = await getSlotAvailability(vehicleType, date, time, isPremium);
    if (!availability.available) {
      return res.status(409).json({
        success: false,
        code: availability.onlyPriorityLeft ? 'PRIORITY_ONLY' : 'FULLY_BOOKED',
        message: availability.onlyPriorityLeft
          ? `All standard ${vt.label} slots for this hour are taken. Remaining vehicles are reserved for Premium members (priority booking).`
          : `No ${vt.label} is available for this hour. Please try another time or vehicle type.`
      });
    }

    const route = await resolveRouteForVehicle(vehicleType, pickup, destination);
    const fare = computeFare({
      vehicleTypeId: vehicleType,
      route,
      pickupHour: bdHour(schedule.pickupDateTime),
      discountPct: plan?.vehicleDiscountPct || 0
    });

    const bookingRef = generateBookingRef();
    const driver = isPremium ? pickDriver(vehicleType, bookingRef) : null;

    const booking = await F3VehicleBooking.create({
      user: req.user._id,
      bookingRef,
      vehicleType,
      vehicleLabel: vt.label,
      pickup: toEndpoint(pickup),
      destination: toEndpoint(destination),
      pickupDate: date,
      pickupTime: time,
      pickupDateTime: schedule.pickupDateTime,
      slotKey: buildSlotKey(vehicleType, date, time),
      passengers: pax,
      contactPhone: cleanPhone,
      notes: String(notes || '').trim().slice(0, 300),
      route: {
        distanceKm: route.distanceKm,
        durationMins: route.durationMins,
        straightLineDistanceKm: route.straightLineDistanceKm,
        source: route.source,
        provider: route.provider
      },
      fare,
      isPriority: isPremium,
      membershipPlan: membership?.plan || null,
      // Priority booking: premium members get a confirmed booking with a driver immediately.
      status: isPremium ? 'confirmed' : 'pending',
      driver: driver ? { ...driver, assignedAt: new Date() } : undefined,
      statusHistory: isPremium
        ? [
            { status: 'pending', by: `${req.user.name || 'Traveller'} (you)`, note: 'Booking placed as a Premium priority booking' },
            {
              status: 'confirmed',
              by: DISPATCH,
              note: `Priority booking for Premium members — ${driver?.name || 'a driver'}${driver ? ` (${driver.vehiclePlate})` : ''} assigned instantly`
            }
          ]
        : [
            {
              status: 'pending',
              by: `${req.user.name || 'Traveller'} (you)`,
              note: `Booking placed — waiting for the nearest driver to accept (about ${BOOKING_RULES.standardAutoConfirmSeconds} seconds)`
            }
          ]
    });

    res.status(201).json({
      success: true,
      message: isPremium
        ? `Priority booking confirmed! ${driver?.name || 'Your driver'} has been assigned.`
        : `Booking received. A driver will be assigned within ${BOOKING_RULES.standardAutoConfirmSeconds} seconds.`,
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/vehicles/bookings
 * Protected. The current user's bookings (optionally ?status=upcoming|past|cancelled).
 */
export const getMyBookings = async (req, res, next) => {
  try {
    await refreshBookingLifecycle({ user: req.user._id });

    // Two lists: active bookings (pending / confirmed) and the cancellation history.
    const filter = { user: req.user._id };
    filter.status = req.query.status === 'cancelled' ? 'cancelled' : { $in: ACTIVE_STATUSES };

    const sort = req.query.status === 'cancelled' ? { cancelledAt: -1 } : { createdAt: -1 };
    const bookings = await F3VehicleBooking.find(filter).sort(sort).limit(50).lean();

    const stats = await F3VehicleBooking.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          active: { $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          totalSpent: {
            $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, '$fare.total', { $ifNull: ['$fare.cancellationFee', 0] }] }
          },
          totalSaved: { $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, '$fare.premiumDiscount', 0] } }
        }
      }
    ]);

    // Older bookings (created before statusHistory existed) get a synthesized timeline.
    for (const b of bookings) {
      if (!b.statusHistory?.length) b.statusHistory = [{ status: b.status, note: '', at: b.updatedAt }];
    }

    res.status(200).json({
      success: true,
      autoConfirmSeconds: BOOKING_RULES.standardAutoConfirmSeconds,
      cancellationReasons: CANCELLATION_REASONS,
      total: bookings.length,
      stats: stats[0] ? { ...stats[0], _id: undefined } : { totalBookings: 0, active: 0, cancelled: 0, totalSpent: 0, totalSaved: 0 },
      data: bookings
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/vehicles/bookings/:id
 */
export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID.' });
    }
    await refreshBookingLifecycle({ _id: id, user: req.user._id });
    const booking = await F3VehicleBooking.findById(id).lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this booking.' });
    }
    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/feature3/vehicles/bookings/:id/cancel
 * Protected. Cancels a pending/confirmed booking. Late cancellations incur a fee
 * unless the user has a Voyager/Elite membership (free cancellation perk).
 */
export const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID.' });
    }
    const booking = await F3VehicleBooking.findById(id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this booking.' });
    }
    if (!ACTIVE_STATUSES.includes(booking.status)) {
      return res.status(400).json({ success: false, message: `A ${booking.status} booking cannot be cancelled.` });
    }
    if (booking.pickupDateTime.getTime() <= Date.now()) {
      return res.status(400).json({ success: false, message: 'This trip has already started and can no longer be cancelled.' });
    }
    const reason = String(req.body?.reason || '').trim().slice(0, 200);
    if (reason.length < 3) {
      return res.status(400).json({ success: false, message: 'Please choose or type a reason for cancelling.' });
    }
    const cancelledBy = req.user.role === 'admin' && booking.user.toString() !== req.user._id.toString()
      ? `${req.user.name || 'Admin'} (admin)`
      : `${req.user.name || 'Traveller'} (you)`;

    const { plan } = await getMembershipContext(req.user._id);
    const freeCancellationPerk = plan && plan.tierRank >= PREMIUM_PLANS.voyager.tierRank;
    const hoursToPickup = (booking.pickupDateTime.getTime() - Date.now()) / 3600000;
    const isLate = hoursToPickup < BOOKING_RULES.freeCancellationHoursStandard;
    const cancellationFee =
      isLate && !freeCancellationPerk ? Math.round((booking.fare.total * BOOKING_RULES.lateCancellationFeePct) / 100) : 0;

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = reason;
    booking.cancelledBy = cancelledBy;
    booking.fare.cancellationFee = cancellationFee;
    booking.statusHistory.push({
      status: 'cancelled',
      by: cancelledBy,
      note: `Reason: ${reason}${cancellationFee ? ` · late cancellation fee ৳${cancellationFee}` : ' · free of charge'}`
    });
    await booking.save();

    res.status(200).json({
      success: true,
      message: cancellationFee
        ? `Booking cancelled. A late cancellation fee of ৳${cancellationFee} applies.`
        : 'Booking cancelled free of charge.',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
