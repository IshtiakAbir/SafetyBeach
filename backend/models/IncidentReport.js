import mongoose from 'mongoose';

const incidentReportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  incidentType: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 3000
  },
  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  incidentDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Under Review', 'Resolved', 'Rejected'],
    default: 'Pending',
    index: true
  },
  adminNote: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  }
}, {
  timestamps: true,
  collection: 'f4_traveller_incident_reports'
});

const IncidentReport = mongoose.models.IncidentReport ||
  mongoose.model('IncidentReport', incidentReportSchema);

export default IncidentReport;
