const BEACHES = {
  "Cox's Bazar": {
    latitude: 21.4272,
    longitude: 92.0058
  },
  Kuakata: {
    latitude: 21.8167,
    longitude: 90.1167
  },
  'Saint Martin': {
    latitude: 20.6274,
    longitude: 92.3220
  }
};

const CACHE_DURATION = 5 * 60 * 1000;
const MAX_DATA_AGE = 30 * 60 * 1000;
const cache = new Map();

const PARAMETERS = [
  'wave_height',
  'wave_direction',
  'wave_period',
  'wind_wave_height',
  'swell_wave_height',
  'ocean_current_velocity',
  'ocean_current_direction',
  'sea_level_height_msl'
];

function numeric(value) {
  return Number.isFinite(value) ? value : null;
}

function unavailable(location) {
  return {
    available: false,
    location,
    source: 'Open-Meteo Marine API',
    message: 'Marine forecast data unavailable.'
  };
}

export async function getMarineData(location) {
  if (!Object.hasOwn(BEACHES, location)) {
    return unavailable(location);
  }

  const coordinates = BEACHES[location];
  const cached = cache.get(location);

  if (
    cached &&
    Date.now() - cached.fetchedAt < CACHE_DURATION &&
    Date.now() - cached.modelTime < MAX_DATA_AGE
  ) {
    return cached.data;
  }

  try {
    const params = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
      current: PARAMETERS.join(','),
      timezone: 'GMT'
    });

    const response = await fetch(
      'https://marine-api.open-meteo.com/v1/marine?' +
      params.toString(),
      {
        signal: AbortSignal.timeout(12000)
      }
    );

    if (!response.ok) {
      throw new Error('Marine API HTTP ' + response.status);
    }

    const payload = await response.json();
    const current = payload.current;

    if (!current || typeof current.time !== 'string') {
      throw new Error('Marine data missing');
    }

    const modelTime = Date.parse(current.time + 'Z');

    if (
      !Number.isFinite(modelTime) ||
      Math.abs(Date.now() - modelTime) > MAX_DATA_AGE
    ) {
      throw new Error('Marine forecast timestamp invalid');
    }

    const data = {
      available: true,
      location,
      source: 'Open-Meteo Marine API',
      dataType: 'MODEL_FORECAST',
      modelTime: new Date(modelTime).toISOString(),
      fetchedAt: new Date().toISOString(),

      modelCoordinates: {
        latitude: payload.latitude,
        longitude: payload.longitude
      },

      waveHeight: numeric(current.wave_height),
      waveDirection: numeric(current.wave_direction),
      wavePeriod: numeric(current.wave_period),
      windWaveHeight: numeric(current.wind_wave_height),
      swellWaveHeight: numeric(current.swell_wave_height),
      currentVelocity: numeric(current.ocean_current_velocity),
      currentDirection: numeric(current.ocean_current_direction),
      seaLevel: numeric(current.sea_level_height_msl)
    };

    cache.set(location, {
      fetchedAt: Date.now(),
      modelTime,
      data
    });

    return data;

  } catch (error) {
    console.error('Marine API:', location, error.message);
    return unavailable(location);
  }
}
