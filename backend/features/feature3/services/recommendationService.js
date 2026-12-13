import axios from 'axios';
import Location from '../../../models/Location.js';
import F3VehicleBooking from '../models/VehicleBooking.js';
import F3SavedRouteCalculation from '../models/SavedRouteCalculation.js';
import { haversineDistanceKm } from './distanceService.js';

/**
 * Module 4 — Personalized AI Travel Recommendation Engine (Premium only)
 *
 * A transparent scoring model that personalises Cox's Bazar recommendations using:
 *   1. The member's saved preferences (interests, budget, travel style)
 *   2. Their own trip history (vehicle bookings + saved routes from Module 2/3)
 *   3. LIVE coastal weather from the Open-Meteo forecast API (free, no key)
 * Every recommendation comes with human-readable reasons ("why this was picked").
 */

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const COXS_BAZAR = { latitude: 21.4272, longitude: 92.0058 };
const WEATHER_TTL_MS = 15 * 60 * 1000;
let weatherCache = null;

const INTEREST_PROFILES = {
  beaches: { categories: ['Beach'], keywords: ['beach', 'sea', 'surf', 'shore', 'sunset', 'swim', 'sand'] },
  food: { categories: ['Restaurant'], keywords: ['seafood', 'food', 'cafe', 'restaurant', 'dining', 'fish', 'cuisine'] },
  adventure: { categories: [], keywords: ['adventure', 'hike', 'hill', 'island', 'trek', 'waterfall', 'parasail', 'surf', 'jeep', 'cliff'] },
  relaxation: { categories: ['Hotel'], keywords: ['resort', 'spa', 'calm', 'quiet', 'relax', 'peaceful', 'pool', 'sunset'] },
  culture: { categories: ['Tourist Attraction'], keywords: ['temple', 'pagoda', 'museum', 'culture', 'heritage', 'market', 'monastery', 'history'] },
  family: { categories: [], keywords: ['family', 'kids', 'children', 'park', 'safe', 'zoo', 'aquarium'] },
  photography: { categories: [], keywords: ['view', 'sunset', 'sunrise', 'scenic', 'photo', 'panorama', 'drive', 'hill'] }
};

const WEATHER_CODE_LABELS = [
  [0, 'Clear sky'],
  [3, 'Partly cloudy'],
  [48, 'Foggy'],
  [57, 'Drizzle'],
  [67, 'Rain'],
  [77, 'Snow'],
  [82, 'Rain showers'],
  [99, 'Thunderstorm']
];

const describeWeatherCode = (code) => {
  for (const [max, label] of WEATHER_CODE_LABELS) {
    if (code <= max) return label;
  }
  return 'Unknown';
};

/** Live weather from Open-Meteo (cached). Returns null when unreachable. */
export const getCoastalWeather = async () => {
  if (weatherCache && Date.now() - weatherCache.at < WEATHER_TTL_MS) return weatherCache.value;
  try {
    const { data } = await axios.get(OPEN_METEO_URL, {
      params: {
        latitude: COXS_BAZAR.latitude,
        longitude: COXS_BAZAR.longitude,
        current: 'temperature_2m,wind_speed_10m,weather_code,precipitation',
        daily: 'precipitation_probability_max,uv_index_max',
        forecast_days: 1,
        timezone: 'Asia/Dhaka'
      },
      timeout: 6000
    });
    const value = {
      temperatureC: data?.current?.temperature_2m ?? null,
      windKmh: data?.current?.wind_speed_10m ?? null,
      weatherCode: data?.current?.weather_code ?? 0,
      condition: describeWeatherCode(data?.current?.weather_code ?? 0),
      rainChancePct: data?.daily?.precipitation_probability_max?.[0] ?? null,
      uvIndex: data?.daily?.uv_index_max?.[0] ?? null,
      source: 'Open-Meteo (live)'
    };
    weatherCache = { at: Date.now(), value };
    return value;
  } catch (err) {
    console.warn('⚠️ [Feature 3 Recommendations]: Open-Meteo unavailable —', err.message);
    return null;
  }
};

const textOf = (loc) =>
  [loc.name, loc.shortDescription, ...(loc.tags || []), ...(loc.highlights || [])].join(' ').toLowerCase();

const isBadBeachWeather = (w) =>
  Boolean(w) && ((w.rainChancePct ?? 0) >= 60 || (w.windKmh ?? 0) >= 35 || (w.weatherCode ?? 0) >= 61);

const isGreatBeachWeather = (w) =>
  Boolean(w) && !isBadBeachWeather(w) && (w.temperatureC ?? 0) >= 22 && (w.temperatureC ?? 0) <= 33;

/**
 * Scores a single location for a user profile.
 */
const scoreLocation = (loc, ctx) => {
  const { interests, budget, travelStyle, weather, visitedNames, lastDestination } = ctx;
  const text = textOf(loc);
  const reasons = [];
  let score = 20;

  for (const interest of interests) {
    const profile = INTEREST_PROFILES[interest];
    if (!profile) continue;
    if (profile.categories.includes(loc.category)) {
      score += 30;
      reasons.push(`Matches your interest in ${interest}`);
    }
    const hits = profile.keywords.filter((k) => text.includes(k)).length;
    if (hits > 0) {
      score += Math.min(24, hits * 8);
      if (!profile.categories.includes(loc.category)) reasons.push(`Great for ${interest} lovers`);
    }
  }

  if (['Hotel', 'Restaurant'].includes(loc.category)) {
    const luxurious = /luxury|resort|premium|5-star|five star|fine dining/.test(text);
    const affordable = /budget|affordable|cheap|local|street/.test(text);
    if (budget === 'luxury' && luxurious) {
      score += 12;
      reasons.push('Fits your luxury budget');
    } else if (budget === 'budget' && affordable) {
      score += 12;
      reasons.push('Budget-friendly choice');
    } else if (budget === 'budget' && luxurious) {
      score -= 10;
    }
  }

  if (travelStyle === 'family' && /family|kids|children|safe|park/.test(text)) {
    score += 10;
    reasons.push('Family-friendly');
  } else if (travelStyle === 'couple' && /sunset|romantic|quiet|view/.test(text)) {
    score += 10;
    reasons.push('Romantic spot for couples');
  } else if (travelStyle === 'group' && /adventure|jeep|island|group|market/.test(text)) {
    score += 8;
    reasons.push('Fun for groups');
  } else if (travelStyle === 'solo' && /quiet|hike|explore|cafe|view/.test(text)) {
    score += 8;
    reasons.push('Nice for solo explorers');
  }

  if (weather) {
    if (isBadBeachWeather(weather)) {
      if (loc.category === 'Beach') {
        score -= 25;
        reasons.push(`Lower priority today: ${weather.condition.toLowerCase()} / rough sea risk`);
      } else if (['Restaurant', 'Tourist Attraction', 'Hotel'].includes(loc.category)) {
        score += 10;
        reasons.push('Good indoor/sheltered option for today’s weather');
      }
    } else if (isGreatBeachWeather(weather) && loc.category === 'Beach') {
      score += 12;
      reasons.push(`Ideal beach weather now (${Math.round(weather.temperatureC)}°C, ${weather.condition.toLowerCase()})`);
    }
  }

  if (visitedNames.has(loc.name.toLowerCase())) {
    score -= 15;
    reasons.push('You have been here before — still worth a revisit');
  } else {
    score += 5;
  }

  if (lastDestination && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) {
    const km = haversineDistanceKm(lastDestination.latitude, lastDestination.longitude, loc.latitude, loc.longitude);
    if (km <= 5) {
      score += 10;
      reasons.push(`Only ${km} km from your last trip (${lastDestination.name})`);
    }
  }

  return { score: Math.max(0, Math.min(100, Math.round(score))), reasons: [...new Set(reasons)].slice(0, 4) };
};

const buildTips = (weather, travelStyle) => {
  const tips = [];
  if (!weather) {
    tips.push('Live weather is unavailable right now — check the Beach Safety Guide flags before swimming.');
  } else {
    if (isBadBeachWeather(weather)) tips.push('Sea may be rough today. Avoid swimming beyond the red flags and keep to lifeguard zones.');
    if ((weather.uvIndex ?? 0) >= 7) tips.push(`UV index is high (${weather.uvIndex}). Use SPF 50+ and avoid the beach between 11 AM–3 PM.`);
    if ((weather.temperatureC ?? 0) >= 31) tips.push('It is hot — carry water and plan beach time for the morning or sunset.');
    if (isGreatBeachWeather(weather)) tips.push('Great conditions for a Marine Drive trip by Chander Gari to Himchari and Inani.');
  }
  if (travelStyle === 'family') tips.push('Book an SUV / Microbus for families — car seats can be requested in the booking notes.');
  tips.push('Premium tip: priority vehicle booking guarantees a ride even on busy sunset hours.');
  return tips;
};

/**
 * Generates personalized recommendations for a premium member.
 */
export const generateRecommendations = async ({ userId, preferences = {}, overrides = {} }) => {
  const interests = (overrides.interests?.length ? overrides.interests : preferences.interests) || [];
  const budget = overrides.budget || preferences.budget || 'moderate';
  const travelStyle = overrides.travelStyle || preferences.travelStyle || 'couple';
  const effectiveInterests = interests.length ? interests : ['beaches', 'food', 'photography'];

  const [locations, bookings, savedRoutes, weather] = await Promise.all([
    Location.find({ isActive: true })
      .select('name slug category shortDescription tags highlights latitude longitude coverImage address visitingInformation')
      .lean(),
    F3VehicleBooking.find({ user: userId, status: { $ne: 'cancelled' } })
      .sort({ pickupDateTime: -1 })
      .limit(20)
      .select('destination vehicleType pickupDateTime')
      .lean(),
    F3SavedRouteCalculation.find({ user: userId }).sort({ createdAt: -1 }).limit(20).select('destination').lean(),
    getCoastalWeather()
  ]);

  const visitedNames = new Set(
    [...bookings.map((b) => b.destination?.name), ...savedRoutes.map((r) => r.destination?.name)]
      .filter(Boolean)
      .map((n) => n.toLowerCase())
  );
  const lastDestination = bookings[0]?.destination || savedRoutes[0]?.destination || null;

  const ctx = { interests: effectiveInterests, budget, travelStyle, weather, visitedNames, lastDestination };

  const scored = locations
    .map((loc) => {
      const { score, reasons } = scoreLocation(loc, ctx);
      return {
        id: loc._id,
        name: loc.name,
        slug: loc.slug,
        category: loc.category,
        shortDescription: loc.shortDescription,
        coverImage: loc.coverImage,
        address: loc.address,
        latitude: loc.latitude,
        longitude: loc.longitude,
        openingHours: loc.visitingInformation?.openingHours || '',
        matchScore: score,
        reasons: reasons.length ? reasons : ['Popular with SafetyBeach travellers']
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  const topPicks = scored.slice(0, 8);
  const firstOf = (category, exclude = []) => scored.find((s) => s.category === category && !exclude.includes(s.name));

  const badWeather = isBadBeachWeather(weather);
  const morning = badWeather ? firstOf('Tourist Attraction') : firstOf('Beach');
  const lunch = firstOf('Restaurant');
  const afternoon = badWeather
    ? firstOf('Tourist Attraction', [morning?.name])
    : firstOf('Tourist Attraction') || firstOf('Beach', [morning?.name]);
  const evening =
    scored.find((s) => s.category === 'Beach' && /sunset/i.test(`${s.shortDescription} ${s.reasons.join(' ')}`) && s.name !== morning?.name) ||
    firstOf('Beach', [morning?.name]) ||
    firstOf('Restaurant', [lunch?.name]);

  const groupVehicle = { family: 'suv', group: 'chander_gari', solo: 'motorbike', couple: 'sedan' }[travelStyle] || 'cng';

  return {
    generatedAt: new Date().toISOString(),
    profile: { interests: effectiveInterests, budget, travelStyle },
    weather,
    historySignals: {
      tripsAnalysed: bookings.length + savedRoutes.length,
      lastDestination: lastDestination?.name || null
    },
    topPicks,
    dayPlan: [
      morning && { slot: 'Morning (8–11 AM)', place: morning },
      lunch && { slot: 'Lunch (1 PM)', place: lunch },
      afternoon && { slot: 'Afternoon (3–5 PM)', place: afternoon },
      evening && { slot: 'Sunset / Evening', place: evening }
    ].filter(Boolean),
    suggestedVehicleType: groupVehicle,
    tips: buildTips(weather, travelStyle)
  };
};
