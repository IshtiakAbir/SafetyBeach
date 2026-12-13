import mongoose from 'mongoose';

const surfingForecastCacheSchema = new mongoose.Schema({

    locationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Location',
        required: true
    },

    latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90
    },

    longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180
    },

    category: {
        type: String,
        enum: ['weather', 'marine'],
        required: true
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
    collection: 'f1_surfing_forecast_cache'
});

surfingForecastCacheSchema.index(
    {
        locationId: 1,
        latitude: 1,
        longitude: 1,
        category: 1
    },
    { unique: true }
);

surfingForecastCacheSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

export default mongoose.models.F1SurfingForecastCache ||
    mongoose.model(
        'F1SurfingForecastCache',
        surfingForecastCacheSchema
    );
