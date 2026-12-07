import mongoose from 'mongoose';

const forecastCacheSchema = new mongoose.Schema({
    location: {
        type: String,
        required: true,
        enum: ["Cox's Bazar", "Kuakata", "Saint Martin"]
    },

    category: {
        type: String,
        required: true,
        enum: ['weather', 'marine']
    },

    source: {
        type: String,
        required: true
    },

    modelTime: {
        type: Date,
        required: true
    },

    fetchedAt: {
        type: Date,
        required: true
    },

    payload: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },

    expiresAt: {
        type: Date,
        required: true
    }

}, {
    timestamps: true,
    collection: 'f1_forecast_cache'
});

forecastCacheSchema.index(
    { location: 1, category: 1 },
    { unique: true }
);

forecastCacheSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

export default mongoose.models.F1ForecastCache ||
    mongoose.model('F1ForecastCache', forecastCacheSchema);