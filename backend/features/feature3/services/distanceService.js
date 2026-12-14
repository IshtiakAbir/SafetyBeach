const EARTH_RADIUS_KM = 6371;

export const TRAVEL_MODES = {
  walking: {
    mode: 'walking',
    label: 'Walking',
    avgSpeedKmh: 4.8,
    tortuosity: 1.12,
    boardingBufferMins: 0,
    trafficSensitive: false
  },
  bicycle: {
    mode: 'bicycle',
    label: 'Bicycle',
    avgSpeedKmh: 14,
    tortuosity: 1.15,
    boardingBufferMins: 1,
    trafficSensitive: false
  },
  cng: {
    mode: 'cng',
    label: 'CNG Auto-Rickshaw',
    avgSpeedKmh: 26,
    tortuosity: 1.22,
    boardingBufferMins: 3,
    trafficSensitive: true
  },
  motorbike: {
    mode: 'motorbike',
    label: 'Motorbike',
    avgSpeedKmh: 34,
    tortuosity: 1.2,
    boardingBufferMins: 2,
    trafficSensitive: true
  },
  car: {
    mode: 'car',
    label: 'Private Car / Taxi',
    avgSpeedKmh: 36,
    tortuosity: 1.22,
    boardingBufferMins: 3,
    trafficSensitive: true
  },
  bus: {
    mode: 'bus',
    label: 'Local / Tourist Bus',
    avgSpeedKmh: 24,
    tortuosity: 1.25,
    boardingBufferMins: 8,
    trafficSensitive: true
  },
  speedboat: {
    mode: 'speedboat',
    label: 'Speedboat / Boat',
    avgSpeedKmh: 36,
    tortuosity: 1.08,
    boardingBufferMins: 10,
    trafficSensitive: false
  }
};

const TRAFFIC_MULTIPLIER = {
  light: 1.15,
  moderate: 1.0,
  peak: 0.72
};

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

/**
 * Great-circle Haversine distance in km (rounded to 2 decimals).
 */
export const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
};

/**
 * Computes compass bearing (0-360 deg) and 8-point cardinal direction.
 */
export const calculateBearingAndDirection = (lat1, lon1, lat2, lon2) => {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLon = toRad(lon2 - lon1);

  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(bearing / 45) % 8;

  return {
    bearingDegrees: Math.round(bearing),
    compassDirection: dirs[idx]
  };
};

export const formatDuration = (totalMinutes) => {
  const mins = Math.max(1, Math.round(totalMinutes));
  if (mins < 60) {
    return `${mins} min${mins === 1 ? '' : 's'}`;
  }
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (rem === 0) {
    return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  }
  return `${hrs} hr${hrs === 1 ? '' : 's'} ${rem} min${rem === 1 ? '' : 's'}`;
};

const isIslandPoint = (point) => {
  if (!point) return false;
  if (point.isIsland) return true;
  const name = (point.name || '').toLowerCase();
  return name.includes('island') || name.includes('adinath') || name.includes('sonadia') || name.includes('maheshkhali');
};

/**
 * Estimates travel distance & journey time for a specific mode and compares all modes.
 */
export const estimateTravelMetrics = ({
  origin,
  destination,
  travelMode = 'cng',
  trafficCondition = 'moderate'
}) => {
  const straightLineDistanceKm = haversineDistanceKm(
    origin.latitude,
    origin.longitude,
    destination.latitude,
    destination.longitude
  );
  const straightLineMiles = Math.round(straightLineDistanceKm * 0.621371 * 100) / 100;

  const { bearingDegrees, compassDirection } = calculateBearingAndDirection(
    origin.latitude,
    origin.longitude,
    destination.latitude,
    destination.longitude
  );

  const involvesIsland = isIslandPoint(origin) || isIslandPoint(destination);
  const safeTraffic = TRAFFIC_MULTIPLIER[trafficCondition] ? trafficCondition : 'moderate';
  const trafficFactor = TRAFFIC_MULTIPLIER[safeTraffic];

  const computeForMode = (modeKey) => {
    const profile = TRAVEL_MODES[modeKey] || TRAVEL_MODES.cng;
    const distanceKm = Math.round(straightLineDistanceKm * profile.tortuosity * 100) / 100;
    const effectiveSpeed = profile.trafficSensitive
      ? profile.avgSpeedKmh * trafficFactor
      : profile.avgSpeedKmh;

    const rawMins = distanceKm === 0 ? 1 : (distanceKm / effectiveSpeed) * 60 + profile.boardingBufferMins;
    const durationMins = Math.max(1, Math.round(rawMins));

    return {
      mode: profile.mode,
      label: profile.label,
      distanceKm,
      durationMins,
      durationFormatted: formatDuration(durationMins),
      avgSpeedKmh: Math.round(effectiveSpeed * 10) / 10,
      recommended: false
    };
  };

  // Pick a sensible recommended mode based on distance & island status
  let recommendedMode = 'cng';
  if (involvesIsland) {
    recommendedMode = 'speedboat';
  } else if (straightLineDistanceKm <= 1.5) {
    recommendedMode = 'walking';
  } else if (straightLineDistanceKm <= 12) {
    recommendedMode = 'cng';
  } else {
    recommendedMode = 'car';
  }

  const applicableModes = involvesIsland
    ? ['speedboat', 'walking', 'cng', 'car']
    : ['walking', 'bicycle', 'cng', 'motorbike', 'car', 'bus'];

  const modeComparisons = applicableModes.map((m) => {
    const res = computeForMode(m);
    return { ...res, recommended: m === recommendedMode };
  });

  const activeModeKey = TRAVEL_MODES[travelMode] ? travelMode : 'cng';
  const selectedEstimate = computeForMode(activeModeKey);

  // Build contextual coastal travel advisories
  const advisories = [];
  if (straightLineDistanceKm === 0) {
    advisories.push('Origin and destination are at the same coastal coordinates.');
  } else {
    if (involvesIsland) {
      advisories.push(
        'Route involves an offshore island (Maheshkhali / Sonadia). Speedboat or ferry transfer from 6 No. Ghat is required.'
      );
    }
    if (straightLineDistanceKm <= 1.5 && !involvesIsland) {
      advisories.push('Short coastal hop — easily walkable along the beachfront or sidewalk.');
    }
    if (straightLineDistanceKm >= 15 && !involvesIsland) {
      advisories.push(
        'Longer coastal route along Marine Drive. Reserved car, motorbike, or Chander Gari jeep is most comfortable.'
      );
    }
    if (safeTraffic === 'peak') {
      advisories.push(
        'Peak sunset / weekend traffic applied — allow extra time around Kolatoli Circle and Laboni Beach Road.'
      );
    }
  }

  return {
    origin,
    destination,
    travelMode: activeModeKey,
    travelModeLabel: selectedEstimate.label,
    trafficCondition: safeTraffic,
    straightLineDistanceKm,
    straightLineDistanceMiles: straightLineMiles,
    estimatedRoadDistanceKm: selectedEstimate.distanceKm,
    estimatedRoadDistanceMeters: Math.round(selectedEstimate.distanceKm * 1000),
    estimatedDurationMins: selectedEstimate.durationMins,
    estimatedDurationFormatted: selectedEstimate.durationFormatted,
    bearingDegrees,
    compassDirection,
    involvesIsland,
    recommendedMode,
    modeComparisons,
    advisories
  };
};

/**
 * Computes leg-by-leg distance and cumulative journey time for a multi-stop itinerary.
 */
export const computeMultiStopItinerary = (stops, travelMode = 'cng', trafficCondition = 'moderate') => {
  const legs = [];
  let totalStraightKm = 0;
  let totalRouteKm = 0;
  let totalDurationMins = 0;

  for (let i = 0; i < stops.length - 1; i += 1) {
    const legEstimate = estimateTravelMetrics({
      origin: stops[i],
      destination: stops[i + 1],
      travelMode,
      trafficCondition
    });

    totalStraightKm += legEstimate.straightLineDistanceKm;
    totalRouteKm += legEstimate.estimatedRoadDistanceKm;
    totalDurationMins += legEstimate.estimatedDurationMins;

    legs.push({
      legNumber: i + 1,
      from: stops[i],
      to: stops[i + 1],
      straightLineDistanceKm: legEstimate.straightLineDistanceKm,
      estimatedDistanceKm: legEstimate.estimatedRoadDistanceKm,
      durationMins: legEstimate.estimatedDurationMins,
      durationFormatted: legEstimate.estimatedDurationFormatted,
      compassDirection: legEstimate.compassDirection
    });
  }

  return {
    travelMode,
    trafficCondition,
    stopCount: stops.length,
    totalStraightLineKm: Math.round(totalStraightKm * 100) / 100,
    totalDistanceKm: Math.round(totalRouteKm * 100) / 100,
    totalDurationMins,
    totalDurationFormatted: formatDuration(totalDurationMins),
    legs
  };
};
