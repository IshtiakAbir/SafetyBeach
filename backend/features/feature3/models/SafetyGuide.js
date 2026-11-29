import mongoose from 'mongoose';

/**
 * Beach Safety Guide Schema
 * Collection: safety_guides (in cse471_db)
 */
const safetyGuideSchema = new mongoose.Schema(
  {
    guideNumber: {
      type: Number,
      index: true
    },
    category: {
      type: String,
      required: [true, 'Safety guide category is required'],
      trim: true,
      lowercase: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Safety guide title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters']
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Subtitle cannot exceed 300 characters']
    },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'info'],
      default: 'info'
    },
    tips: {
      type: [String],
      required: [true, 'At least one safety tip is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((t) => typeof t === 'string' && t.trim().length > 0),
        message: 'Tips must be a non-empty array of strings'
      }
    },
    detailedGuidance: {
      type: String,
      default: '',
      trim: true
    },
    isCore: {
      type: Boolean,
      default: false
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'safety_guides'
  }
);

safetyGuideSchema.index({ title: 'text', subtitle: 'text', tips: 'text' });

const F3SafetyGuide = mongoose.model('F3SafetyGuide', safetyGuideSchema);

export default F3SafetyGuide;
