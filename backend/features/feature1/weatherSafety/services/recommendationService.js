const MAX_RECORD_AGE_MS = 30 * 60 * 1000;

export function generateRecommendations(weather, alerts = [], now = Date.now()) {
  const activities = ['Swimming', 'Surfing', 'Beach Visit'];

  const recordTime = new Date(weather?.createdAt).getTime();

  const stale =
    !Number.isFinite(recordTime) ||
    recordTime > now ||
    now - recordTime > MAX_RECORD_AGE_MS;

  const incomplete = [
    weather?.temperature,
    weather?.windSpeed,
    weather?.rainfall,
    weather?.humidity
  ].some(value => !Number.isFinite(value)) ||
    typeof weather?.condition !== 'string';

  const activeAlerts = alerts.filter(
    alert => alert.active === true &&
    alert.location === weather?.location
  );

  const danger = activeAlerts.some(
    alert => alert.severity === 'DANGER'
  );

  const thunderstorm = /thunder|storm|lightning/i.test(
    weather?.condition || ''
  );

  const reasons = [];

  if (danger) {
    reasons.push('An active danger alert has been reported.');
  }

  if (thunderstorm) {
    reasons.push('Thunderstorm or storm conditions reported.');
  }

  const warning = activeAlerts.some(
    alert => alert.severity === 'WARNING'
  );

  if (warning) {
    reasons.push('An active weather warning has been reported.');
  }

  if (weather?.rainfall > 0) {
    reasons.push('Precipitation has been reported.');
  }

  if (stale) {
    reasons.push('The latest stored weather record is outdated or invalid.');
  }

  if (incomplete) {
    reasons.push('Required weather information is incomplete.');
  }

  const recommendations = activities.map(activity => {
    let status = 'UNVERIFIED';
    let message = '';

    if (danger || thunderstorm) {
      status = 'AVOID';
      message = 'Avoid this activity and follow official weather warnings.';
    } else if (stale || incomplete) {
      message = 'Reliable current conditions could not be established.';
    } else if (activity !== 'Beach Visit') {
      message = 'Marine conditions are not verified. Consult lifeguards, beach flags and official marine warnings.';
    } else if (warning || weather.rainfall > 0) {
      status = 'CAUTION';
      message = 'Weather concerns have been reported. Check official local advice before visiting.';
    } else {
      message = 'No active weather alert was found, but beach safety has not been independently verified.';
    }

    return {
      activity,
      status,
      message
    };
  });

  return {
    location: weather?.location || null,
    recordTime: weather?.createdAt || null,
    generatedAt: new Date(now).toISOString(),
    dataQuality: stale ? 'STALE' : incomplete ? 'INCOMPLETE' : 'RECENT_RECORD',
    reasons,
    recommendations,
    disclaimer: 'Weather-based guidance only. This is not an official beach safety clearance.'
  };
}
