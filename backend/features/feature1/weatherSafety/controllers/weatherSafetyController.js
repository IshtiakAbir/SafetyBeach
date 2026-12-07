import { getMarineData } from '../services/marineService.js';
import Weather from '../../../feature2/models/Weather.js';
import Alert from '../../../feature2/models/Alert.js';
import { generateMarineRecommendations } from '../services/marineRecommendationService.js';

const BEACHES = [
  "Cox's Bazar",
  'Kuakata',
  'Saint Martin'
];

export async function getWeatherSafety(req, res) {
  try {
    const location = req.query.location;

    if (location !== undefined && !BEACHES.includes(location)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid beach location.',
        supportedLocations: BEACHES
      });
    }

    const locations = location ? [location] : BEACHES;

    const data = await Promise.all(
      locations.map(async beach => {
        const [weather, alerts, marine] = await Promise.all([
          Weather.findOne({ location: beach })
            .sort({ createdAt: -1 })
            .lean(),

          Alert.find({
            location: beach,
            active: true
          }).lean(),
          getMarineData(beach)
        ]);

        const result = generateMarineRecommendations(
          weather || { location: beach },
          alerts,
          marine
        );

        return {
          ...result,
          marine,
          location: beach,
          weather: weather ? {
            temperature: weather.temperature,
            humidity: weather.humidity,
            windSpeed: weather.windSpeed,
            rainfall: weather.rainfall,
            condition: weather.condition,
            createdAt: weather.createdAt
          } : null,
          alerts: alerts.map(alert => ({
            type: alert.type,
            severity: alert.severity,
            message: alert.message
          }))
        };
      })
    );

    res.set('Cache-Control', 'no-store');

    return res.json({
      success: true,
      supportedLocations: BEACHES,
      data
    });

  } catch (error) {
    console.error('Weather safety error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve weather safety recommendations.'
    });
  }
}
