import Alert from '../models/Alert.js';
import Subscriber from '../models/Subscriber.js';
import { sendAlertEmail } from './mailService.js';

export const evaluateAlerts = async (w) => {
  const found = [];

  if (w.windSpeed >= 62) {
    found.push({ type: 'STORM', severity: 'DANGER', message: `Storm-force winds ${w.windSpeed} km/h` });
  } else if (w.windSpeed >= 40) {
    found.push({ type: 'HIGH_WIND', severity: 'WARNING', message: `Strong winds ${w.windSpeed} km/h` });
  }

  if (w.rainfall >= 50) {
    found.push({ type: 'HEAVY_RAIN', severity: 'DANGER', message: `Heavy rainfall ${w.rainfall} mm` });
  } else if (w.rainfall >= 20) {
    found.push({ type: 'HEAVY_RAIN', severity: 'WARNING', message: `Rainfall ${w.rainfall} mm` });
  }

  if (w.temperature >= 38) {
    found.push({ type: 'EXTREME_HEAT', severity: 'WARNING', message: `Extreme heat ${w.temperature}°C` });
  }

  const created = [];
  for (const a of found) {
    const dup = await Alert.findOne({ location: w.location, type: a.type, active: true });
    if (dup) continue;

    created.push(await Alert.create({ location: w.location, ...a }));
    const subs = await Subscriber.find({ beaches: w.location });
    await Promise.allSettled(subs.map((s) => sendAlertEmail(s.email, w.location, a)));
  }

  await Alert.updateMany(
    { location: w.location, active: true, type: { $nin: found.map((f) => f.type) } },
    { active: false }
  );

  return created;
};
