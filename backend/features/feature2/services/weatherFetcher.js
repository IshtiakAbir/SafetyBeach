import axios from 'axios';
import cron from 'node-cron';
import mongoose from 'mongoose';
import Weather from '../models/Weather.js';
import { evaluateAlerts } from './alertService.js';

const BEACHES = [
  { name: "Cox's Bazar", lat: 21.4272, lon: 92.0058 },
  { name: 'Kuakata', lat: 21.8167, lon: 90.1167 },
  { name: 'Saint Martin', lat: 20.6274, lon: 92.3220 }
];

export async function fetchAll() {
  for (const b of BEACHES) {
    try {
      const { data } = await axios.get('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: b.lat,
          longitude: b.lon,
          current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code'
        }
      });
      const c = data.current;
      const w = await Weather.create({
        location: b.name,
        temperature: c.temperature_2m,
        humidity: c.relative_humidity_2m,
        windSpeed: c.wind_speed_10m,
        rainfall: c.precipitation,
        condition: c.weather_code >= 95 ? 'Thunderstorm' : c.precipitation > 0 ? 'Rainy' : 'Clear'
      });
      await evaluateAlerts(w);
    } catch (e) {
      console.error('Weather fetch failed for', b.name, e.message);
    }
  }
}

let started = false;
export const startWeatherJob = () => {
  if (started) return;
  started = true;

  const runInitialAndSchedule = () => {
    fetchAll();
    cron.schedule('*/15 * * * *', fetchAll);
  };

  if (mongoose.connection.readyState === 1) {
    runInitialAndSchedule();
  } else {
    mongoose.connection.once('open', runInitialAndSchedule);
  }
};
