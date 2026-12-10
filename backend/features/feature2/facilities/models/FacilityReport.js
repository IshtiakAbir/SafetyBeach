import mongoose from 'mongoose';
import { REPORTABLE_STATUSES, ISSUE_TYPES } from './BeachFacility.js';

/**
 * Facility Status Report — Feature 2 / Module 3
 * Collection: f2_facility_reports (in cse471_db)
 *
 * A traveller saying "I'm here and the toilet is working / out of service".
 * Reports are crowd-sourced evidence; the facility's status only changes
 * once enough different travellers agree (or staff set it).
 * Old reports expire automatically after 30 days (TTL index).
 */
const reportSchema = new mongoose.Schema(
  {
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'F2BeachFacility', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: String,
    status: { type: String, enum: REPORTABLE_STATUSES, required: true },
    issues: { type: [{ type: String, enum: ISSUE_TYPES }], default: [] },
    note: { type: String, trim: true, maxlength: 300 },
    // true when this report changed (or confirmed) the facility's status
    applied: { type: Boolean, default: false }
  },
  { timestamps: true, collection: 'f2_facility_reports' }
);

reportSchema.index({ facility: 1, createdAt: -1 });
reportSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });

export default mongoose.model('F2FacilityReport', reportSchema);
