import mongoose from 'mongoose';

/**
 * Per-user Pre-Visit Safety Checklist Progress Schema
 * Collection: f3_checklist_progress (in cse471_db)
 */
const safetyChecklistProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    completedTips: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true,
    collection: 'f3_checklist_progress'
  }
);

const F3ChecklistProgress = mongoose.model('F3ChecklistProgress', safetyChecklistProgressSchema);

export default F3ChecklistProgress;
