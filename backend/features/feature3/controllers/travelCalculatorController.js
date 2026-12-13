import mongoose from 'mongoose';
import Location from '../../../models/Location.js';
import F3BeachFacilityPoint from '../models/BeachFacilityPoint.js';
import F3SavedRouteCalculation from '../models/SavedRouteCalculation.js';
import { ensureTravelDataSeeded } from '../seed/seedTravelData.js';
import {
  computeMultiStopItinerary,
  estimateTravelMetrics,
  formatDuration,
  haversineDistanceKm
} from '../services/distanceService.js';

const VALID_CATEGORIES = [
  'Beach',
  'Hotel',
  'Restaurant',
  'Tourist Attraction',
  'Hospital & Medical',
  'Transport Hub',
  'Emergency & Safety',
  'Facility & ATM'
];

const mapLocationToPoint = (doc) => ({
  pointId: `loc_${doc._id}`,
  sourceCollection: 'locations',
  name: doc.name,
  category: doc.category,
  district: doc.district || "Cox's Bazar",
  address: doc.address || '',
  latitude: doc.latitude,
  longitude: doc.longitude,
  isIsland: /island|adinath/i.test(doc.name || ''),
  facilitiesAvailable: doc.highlights || [],
  openHours: doc.visitingInformation?.openingHours || '',
  notes: doc.shortDescription || ''
});

const mapFacilityToPoint = (doc) => ({
  pointId: `fac_${doc._id}`,
  sourceCollection: 'f3_facility_points',
  pointCode: doc.pointCode,
  name: doc.name,
  category: doc.category,
  district: doc.district || "Cox's Bazar",
  address: doc.address || '',
  latitude: doc.latitude,
  longitude: doc.longitude,
  isIsland: Boolean(doc.isIsland),
  facilitiesAvailable: doc.facilitiesAvailable || [],
  openHours: doc.openHours || '',
  notes: doc.notes || ''
});

export const loadAllUnifiedPoints = async () => {
  await ensureTravelDataSeeded();

  const [sharedLocations, facilityPoints] = await Promise.all([
    Location.find({
      isActive: true,
      latitude: { $ne: null },
      longitude: { $ne: null }
    })
      .select('name category district address latitude longitude shortDescription highlights visitingInformation')
      .lean(),
    F3BeachFacilityPoint.find({}).lean()
  ]);

  const combined = [
    ...sharedLocations.map(mapLocationToPoint),
    ...facilityPoints.map(mapFacilityToPoint)
  ];

  combined.sort((a, b) => a.name.localeCompare(b.name));
  return combined;
};

export const resolveEndpoint = async (pointId, customCoords, fallbackLabel = 'Custom Point') => {
  if (pointId) {
    const cleanId = String(pointId).trim();
    if (cleanId.startsWith('loc_')) {
      const rawId = cleanId.slice(4);
      if (mongoose.Types.ObjectId.isValid(rawId)) {
        const loc = await Location.findOne({ _id: rawId, isActive: true }).lean();
        if (loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) {
          return mapLocationToPoint(loc);
        }
      }
    } else if (cleanId.startsWith('fac_')) {
      const rawId = cleanId.slice(4);
      if (mongoose.Types.ObjectId.isValid(rawId)) {
        const fac = await F3BeachFacilityPoint.findById(rawId).lean();
        if (fac) return mapFacilityToPoint(fac);
      }
    } else if (mongoose.Types.ObjectId.isValid(cleanId)) {
      const [loc, fac] = await Promise.all([
        Location.findOne({ _id: cleanId, isActive: true }).lean(),
        F3BeachFacilityPoint.findById(cleanId).lean()
      ]);
      if (loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) {
        return mapLocationToPoint(loc);
      }
      if (fac) return mapFacilityToPoint(fac);
    }
  }

  if (customCoords) {
    const lat = Number(customCoords.latitude);
    const lng = Number(customCoords.longitude);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return {
        pointId: 'custom_gps',
        name: String(customCoords.name || fallbackLabel).trim(),
        category: String(customCoords.category || 'GPS Pin').trim(),
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        isIsland: false
      };
    }
  }

  return null;
};

const computeNearbyList = (anchorPoint, allPoints, { category = '', maxDistanceKm = 50, limit = 12 } = {}) => {
  return allPoints
    .filter((pt) => pt.pointId !== anchorPoint.pointId)
    .filter((pt) => !category || category === 'all' || pt.category === category)
    .map((pt) => {
      const straightKm = haversineDistanceKm(
        anchorPoint.latitude,
        anchorPoint.longitude,
        pt.latitude,
        pt.longitude
      );
      const walkKm = Math.round(straightKm * 1.12 * 100) / 100;
      const roadKm = Math.round(straightKm * 1.22 * 100) / 100;
      const walkMins = Math.max(1, Math.round((walkKm / 4.8) * 60));
      const cngMins = Math.max(2, Math.round((roadKm / 26) * 60 + 3));

      return {
        ...pt,
        straightLineDistanceKm: straightKm,
        estimatedRoadDistanceKm: roadKm,
        walkingTimeMins: walkMins,
        walkingTimeFormatted: formatDuration(walkMins),
        cngTimeMins: cngMins,
        cngTimeFormatted: formatDuration(cngMins)
      };
    })
    .filter((pt) => pt.straightLineDistanceKm <= maxDistanceKm)
    .sort((a, b) => a.straightLineDistanceKm - b.straightLineDistanceKm)
    .slice(0, limit);
};

/**
 * GET /api/feature3/travel/points
 * Public. Returns unified list of beach points and nearby tourist facilities.
 */
export const getTravelPoints = async (req, res, next) => {
  try {
    const { category = 'all', search = '' } = req.query;
    const allPoints = await loadAllUnifiedPoints();

    const categoryCounts = allPoints.reduce((acc, pt) => {
      acc[pt.category] = (acc[pt.category] || 0) + 1;
      return acc;
    }, {});

    let filtered = allPoints;
    if (category && category !== 'all') {
      filtered = filtered.filter((pt) => pt.category === category);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (pt) =>
          pt.name.toLowerCase().includes(q) ||
          pt.category.toLowerCase().includes(q) ||
          (pt.address || '').toLowerCase().includes(q) ||
          (pt.notes || '').toLowerCase().includes(q)
      );
    }

    return res.status(200).json({
      success: true,
      total: filtered.length,
      categoryCounts,
      data: filtered
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/travel/points
 * Protected. Allows adding a custom beach point or tourist facility.
 */
export const createTravelPoint = async (req, res, next) => {
  try {
    await ensureTravelDataSeeded();
    const {
      name,
      category = 'Facility & ATM',
      district = "Cox's Bazar",
      address = '',
      latitude,
      longitude,
      openHours = '24 Hours',
      notes = '',
      facilitiesAvailable = []
    } = req.body || {};

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!name || !String(name).trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid latitude (-90..90), and valid longitude (-180..180) are required.'
      });
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({
        success: false,
        message: 'Coordinates out of valid range.'
      });
    }

    const safeCategory = VALID_CATEGORIES.includes(category) ? category : 'Facility & ATM';
    const pointCode = `CUST-${Date.now().toString(36).toUpperCase()}`;

    const created = await F3BeachFacilityPoint.create({
      pointCode,
      name: String(name).trim(),
      category: safeCategory,
      district: String(district || "Cox's Bazar").trim(),
      address: String(address || '').trim(),
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      openHours: String(openHours || '24 Hours').trim(),
      notes: String(notes || '').trim(),
      facilitiesAvailable: Array.isArray(facilitiesAvailable)
        ? facilitiesAvailable.map((f) => String(f).trim()).filter(Boolean)
        : [],
      isCore: false,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: 'Custom coastal facility point added to MongoDB.',
      data: mapFacilityToPoint(created)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/travel/calculate
 * Public. Calculates travel distance, journey time, all-mode comparison, and nearby facilities.
 */
export const calculateTravelDistance = async (req, res, next) => {
  try {
    await ensureTravelDataSeeded();
    const {
      originId,
      destinationId,
      originCoords,
      destinationCoords,
      travelMode = 'cng',
      trafficCondition = 'moderate'
    } = req.body || {};

    const [origin, destination] = await Promise.all([
      resolveEndpoint(originId, originCoords, 'Current Location'),
      resolveEndpoint(destinationId, destinationCoords, 'Destination Pin')
    ]);

    if (!origin || !destination) {
      return res.status(400).json({
        success: false,
        message: 'Please select valid origin and destination points (or provide valid coordinates).'
      });
    }

    const result = estimateTravelMetrics({
      origin,
      destination,
      travelMode,
      trafficCondition
    });

    const allPoints = await loadAllUnifiedPoints();
    const nearbyDestinationFacilities = computeNearbyList(destination, allPoints, {
      maxDistanceKm: 15,
      limit: 6
    });

    return res.status(200).json({
      success: true,
      data: {
        ...result,
        nearbyDestinationFacilities
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/travel/multi-stop
 * Public. Calculates multi-stop itinerary distances and cumulative journey time.
 */
export const calculateMultiStopTrip = async (req, res, next) => {
  try {
    await ensureTravelDataSeeded();
    const { stops = [], travelMode = 'cng', trafficCondition = 'moderate' } = req.body || {};

    if (!Array.isArray(stops) || stops.length < 2 || stops.length > 8) {
      return res.status(400).json({
        success: false,
        message: 'Provide between 2 and 8 stops to calculate a multi-stop itinerary.'
      });
    }

    const resolvedStops = [];
    for (let i = 0; i < stops.length; i += 1) {
      const stop = stops[i];
      const resolved =
        typeof stop === 'string'
          ? await resolveEndpoint(stop, null, `Stop ${i + 1}`)
          : await resolveEndpoint(stop?.pointId, stop, `Stop ${i + 1}`);
      if (!resolved) {
        return res.status(400).json({
          success: false,
          message: `Stop #${i + 1} is invalid or missing coordinates.`
        });
      }
      resolvedStops.push(resolved);
    }

    const itinerary = computeMultiStopItinerary(resolvedStops, travelMode, trafficCondition);

    return res.status(200).json({
      success: true,
      data: {
        stops: resolvedStops,
        ...itinerary
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/travel/nearby/:pointId
 * Public. Finds nearby tourist facilities & beach points sorted by distance and journey time.
 */
export const getNearbyFacilities = async (req, res, next) => {
  try {
    const { pointId } = req.params;
    const { category = 'all', maxDistanceKm = 30, limit = 12 } = req.query;

    const anchor = await resolveEndpoint(pointId, null);
    if (!anchor) {
      return res.status(404).json({
        success: false,
        message: 'Reference beach point or facility not found.'
      });
    }

    const allPoints = await loadAllUnifiedPoints();
    const nearby = computeNearbyList(anchor, allPoints, {
      category,
      maxDistanceKm: Math.min(200, Math.max(1, Number(maxDistanceKm) || 30)),
      limit: Math.min(30, Math.max(1, parseInt(limit, 10) || 12))
    });

    return res.status(200).json({
      success: true,
      anchor,
      total: nearby.length,
      data: nearby
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/feature3/travel/history
 * Protected. Fetches saved route calculations for the authenticated user.
 */
export const getSavedRoutes = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.favoritesOnly === 'true') {
      filter.isFavorite = true;
    }

    const routes = await F3SavedRouteCalculation.find(filter)
      .sort({ isFavorite: -1, createdAt: -1 })
      .limit(30)
      .lean();

    return res.status(200).json({
      success: true,
      total: routes.length,
      data: routes
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/feature3/travel/history
 * Protected. Saves a calculated route & journey time to MongoDB.
 */
export const saveRouteCalculation = async (req, res, next) => {
  try {
    const {
      originId,
      destinationId,
      originCoords,
      destinationCoords,
      travelMode = 'cng',
      trafficCondition = 'moderate',
      notes = ''
    } = req.body || {};

    const [origin, destination] = await Promise.all([
      resolveEndpoint(originId, originCoords, 'Current Location'),
      resolveEndpoint(destinationId, destinationCoords, 'Destination Pin')
    ]);

    if (!origin || !destination) {
      return res.status(400).json({
        success: false,
        message: 'Valid origin and destination are required to save a route.'
      });
    }

    const computed = estimateTravelMetrics({
      origin,
      destination,
      travelMode,
      trafficCondition
    });

    const saved = await F3SavedRouteCalculation.create({
      user: req.user._id,
      origin: {
        pointId: origin.pointId,
        name: origin.name,
        category: origin.category,
        latitude: origin.latitude,
        longitude: origin.longitude
      },
      destination: {
        pointId: destination.pointId,
        name: destination.name,
        category: destination.category,
        latitude: destination.latitude,
        longitude: destination.longitude
      },
      travelMode: computed.travelMode,
      trafficCondition: computed.trafficCondition,
      straightLineDistanceKm: computed.straightLineDistanceKm,
      estimatedRoadDistanceKm: computed.estimatedRoadDistanceKm,
      estimatedDurationMins: computed.estimatedDurationMins,
      estimatedDurationFormatted: computed.estimatedDurationFormatted,
      bearingDegrees: computed.bearingDegrees,
      compassDirection: computed.compassDirection,
      modeComparisons: computed.modeComparisons.map((m) => ({
        mode: m.mode,
        label: m.label,
        distanceKm: m.distanceKm,
        durationMins: m.durationMins,
        durationFormatted: m.durationFormatted,
        recommended: m.recommended
      })),
      notes: String(notes || '').trim()
    });

    return res.status(201).json({
      success: true,
      message: 'Route saved to your MongoDB travel history.',
      data: saved
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/feature3/travel/history/:id/favorite
 * Protected. Toggles favorite flag on a saved route.
 */
export const toggleSavedRouteFavorite = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid saved route ID.' });
    }

    const doc = await F3SavedRouteCalculation.findById(id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Saved route not found.' });
    }

    if (doc.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    doc.isFavorite = !doc.isFavorite;
    await doc.save();

    return res.status(200).json({
      success: true,
      data: doc
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/feature3/travel/history/:id
 * Protected. Deletes a saved route from the user's MongoDB history.
 */
export const deleteSavedRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid saved route ID.' });
    }

    const doc = await F3SavedRouteCalculation.findById(id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Saved route not found.' });
    }

    if (doc.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this route.' });
    }

    await doc.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Saved route removed from history.'
    });
  } catch (error) {
    next(error);
  }
};
