import mongoose from 'mongoose';

/**
 * Emergency Contact & Rescue Hotline Schema
 * Collection: emergency_contacts (in cse471_db)
 */
const emergencyContactSchema = new mongoose.Schema(
  {
    contactNumberId: {
      type: Number,
      index: true
    },
    service_name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [120, 'Service name cannot exceed 120 characters']
    },
    contact_number: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      maxlength: [40, 'Contact number cannot exceed 40 characters']
    },
    location_covered: {
      type: String,
      required: [true, 'Location covered is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters']
    },
    category: {
      type: String,
      enum: ['police', 'lifeguard', 'hospital', 'coast_guard', 'other'],
      default: 'other'
    },
    is_24_7: {
      type: Boolean,
      default: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'emergency_contacts'
  }
);

const F3EmergencyContact = mongoose.model('F3EmergencyContact', emergencyContactSchema);

export default F3EmergencyContact;
