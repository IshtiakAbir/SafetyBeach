import mongoose from 'mongoose';

const transportEstimateSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  origin: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  destination: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  distanceKm: {
    type: Number,
    required: true,
    min: 0.1
  },
  passengers: {
    type: Number,
    required: true,
    min: 1
  },
  budget: {
    type: Number,
    default: null,
    min: 0
  },
  busType: {
    type: String,
    default: 'Non-AC'
  },
  estimates: {
    type: [mongoose.Schema.Types.Mixed],
    required: true
  },
  recommendation: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  mlPrediction: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  note: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  collection: 'f4_transport_estimates'
});

const TransportEstimate = mongoose.models.TransportEstimate ||
  mongoose.model('TransportEstimate', transportEstimateSchema);

export default TransportEstimate;
