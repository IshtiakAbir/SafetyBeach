import { generateRecommendations } from './recommendationService.js';

export function generateMarineRecommendations(
  weather,
  alerts = [],
  marine = null,
  now = Date.now()
) {
  const result = generateRecommendations(
    weather,
    alerts,
    now
  );

  const modelTime = Date.parse(marine?.modelTime);

  const marineReady =
    marine?.available === true &&
    marine.location === weather?.location &&
    Number.isFinite(modelTime) &&
    Math.abs(now - modelTime) <= 30 * 60 * 1000 &&
    Number.isFinite(marine.waveHeight) &&
    marine.waveHeight >= 0 &&
    Number.isFinite(marine.wavePeriod) &&
    marine.wavePeriod > 0 &&
    Number.isFinite(marine.currentVelocity) &&
    marine.currentVelocity >= 0;

  result.marineDataQuality = marineReady
    ? 'FORECAST_AVAILABLE'
    : 'UNAVAILABLE_OR_INCOMPLETE';

  const strongWeatherConcern =
    weather?.windSpeed >= 40 ||
    weather?.rainfall >= 20 ||
    weather?.temperature >= 38;

  const severeWeatherConcern =
    weather?.windSpeed >= 62 ||
    weather?.rainfall >= 50;

  const warning = alerts.some(alert =>
    alert.active === true &&
    alert.location === weather?.location &&
    alert.severity === 'WARNING'
  );

  if (strongWeatherConcern) {
    result.reasons.push(
      'Weather values triggered an existing application alert rule.'
    );
  }

  if (!marineReady) {
    result.reasons.push(
      'Complete recent marine forecast data is unavailable.'
    );
  }

  result.recommendations = result.recommendations.map(item => {

    if (item.status === 'AVOID') {
      return item;
    }

    if (severeWeatherConcern) {
      return {
        ...item,
        status: 'AVOID',
        message: 'Severe weather concern detected. Follow official local advice.'
      };
    }

    if (result.dataQuality !== 'RECENT_RECORD') {
      return item;
    }

    if (strongWeatherConcern || warning || weather?.rainfall > 0) {
      return {
        ...item,
        status: 'CAUTION',
        message: 'Weather concerns detected. Check official restrictions before planning this activity.'
      };
    }

    if (item.activity === 'Beach Visit') {
      return {
        ...item,
        status: 'LOCAL_CHECK_REQUIRED',
        message: 'No active weather alert found in the stored data. Check local beach access and conditions.'
      };
    }

    if (!marineReady) {
      return item;
    }

    return {
      ...item,
      status: 'LOCAL_CHECK_REQUIRED',
      message: `Forecast wave height: ${marine.waveHeight} m. Wave period: ${marine.wavePeriod} s. Modelled ocean current: ${marine.currentVelocity} km/h. Local marine safety must be confirmed.`
    };
  });

  return result;
}
