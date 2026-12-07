import { getBeachData } from '../services/beachDataService.js';
import { getBMDWarnings } from '../services/bmdWarningService.js';
import { assessBeach } from '../services/dynamicAssessmentService.js';

const BEACHES = [
    "Cox's Bazar",
    "Kuakata",
    "Saint Martin"
];

export async function getAssessment(req, res) {
    try {
        const location = req.query.location;

        if (
            location !== undefined &&
            !BEACHES.includes(location)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Unsupported beach location.',
                supportedLocations: BEACHES
            });
        }

        const selected = location
            ? [location]
            : BEACHES;

        const [warnings, ...datasets] =
            await Promise.all([
                getBMDWarnings(),
                ...selected.map(getBeachData)
            ]);

        const data = datasets.map(dataset => {
            const result = assessBeach(
                dataset, warnings
            );

            if (
                result.weatherStatus ===
                'NO_WEATHER_HAZARD_DETECTED'
            ) {
                result.weatherStatus =
                    'LIMITED_WEATHER_ASSESSMENT';

                result.activities =
                    result.activities.map(activity =>
                        activity.activity === 'Beach Visit'
                            ? {
                                ...activity,
                                status: 'LIMITED_WEATHER_ASSESSMENT',
                                message: 'No thunderstorm or precipitation detected by current checks. Other hazards and local restrictions remain unverified.'
                            }
                            : activity
                    );
            }

            return {
                ...result,

                weather: dataset.weather,
                marine: dataset.marine,

                collectedAt: dataset.collectedAt,

                dataAvailability:
                    dataset.dataAvailability,

                forecastVerified: false
            };
        });

        res.set('Cache-Control', 'no-store');

        return res.status(200).json({
            success: true,
            feature: 'Weather-Based Safety Recommendations',
            supportedLocations: BEACHES,
            total: data.length,
            generatedAt: new Date().toISOString(),
            data
        });

    } catch (error) {
        console.error(
            '[Weather Assessment]',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Unable to generate beach assessment.'
        });
    }
}