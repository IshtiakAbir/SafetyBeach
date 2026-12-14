import express from 'express';
import mongoose from 'mongoose';
import { protect } from '../../middleware/authMiddleware.js';
import Complaint from '../../models/Complaint.js';
import IncidentReport from '../../models/IncidentReport.js';
import TransportEstimate from '../../models/TransportEstimate.js';
import module3Routes from './module3.js';
import module4Routes from './module4.js';
import { ensureZonesSeeded } from './services/zoneSeed.js';

const router = express.Router();

if (mongoose.connection.readyState === 1) {
  ensureZonesSeeded();
} else {
  mongoose.connection.once('open', () => {
    ensureZonesSeeded();
  });
}

const VEHICLES = [
  { type: 'bus', name: 'Bus', ratePerKm: 8, baseFare: 50, capacity: 40 },
  { type: 'car', name: 'Car', ratePerKm: 25, baseFare: 150, capacity: 4 },
  { type: 'microbus', name: 'Microbus', ratePerKm: 30, baseFare: 200, capacity: 12 }
];

const STATUSES = ['Pending', 'Under Review', 'Resolved', 'Rejected'];

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required.'
    });
  }
  next();
};

const handleError = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ success: false, message });
};

// Feature status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature4',
    assignedMember: 'Member 4',
    gitBranch: 'feature/member-4',
    modules: [
      'module1-transport-cost',
      'module2-complaints-incidents',
      'module3-trip-planner',
      'module4-safety-map'
    ],
    status: 'All 4 Feature 4 modules are active',
    timestamp: new Date().toISOString()
  });
});

// Protected example endpoint
router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Hello from Feature 4!',
    user: { id: req.user._id, name: req.user.name },
    data: []
  });
});

// MODULE 1: Transport cost estimation with ML integration
router.post('/estimate', protect, async (req, res) => {
  try {
    const {
      origin,
      destination,
      distanceKm,
      passengers,
      budget,
      busType = 'Non-AC'
    } = req.body;

    const BUS_TYPES = ['Non-AC', 'AC Business', 'AC Economy', 'AC Sleeper'];

    if (
      typeof origin !== 'string' ||
      !origin.trim() ||
      typeof destination !== 'string' ||
      !destination.trim() ||
      !Number.isFinite(Number(distanceKm)) ||
      Number(distanceKm) <= 0 ||
      !Number.isInteger(Number(passengers)) ||
      Number(passengers) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid locations, distance and passenger count.'
      });
    }

    if (!BUS_TYPES.includes(busType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bus type.'
      });
    }

    const cleanOrigin = origin.trim();
    const cleanDestination = destination.trim();
    const distance = Number(distanceKm);
    const passengerCount = Number(passengers);

    const userBudget = budget === undefined || budget === ''
      ? null
      : Number(budget);

    if (
      userBudget !== null &&
      (!Number.isFinite(userBudget) || userBudget < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid budget.'
      });
    }

    const estimates = VEHICLES.map(vehicle => {
      const totalCost = vehicle.baseFare + distance * vehicle.ratePerKm;
      const suitable = passengerCount <= vehicle.capacity;

      return {
        vehicle: vehicle.name,
        type: vehicle.type,
        distanceKm: distance,
        passengers: passengerCount,
        totalCost: Math.round(totalCost),
        costPerPerson: Math.round(totalCost / passengerCount),
        capacity: vehicle.capacity,
        suitable,
        withinBudget: userBudget === null ? null : totalCost <= userBudget,
        fareSource: 'sample'
      };
    });

    if (!estimates.length) {
      return res.status(400).json({
        success: false,
        message: 'No available vehicle can accommodate this number of passengers.'
      });
    }

    let mlPrediction = null;
    let mlUnavailable = false;

    const busEstimate = estimates.find(option => option.type === 'bus');

    if (busEstimate) {
      try {
        const mlApiUrl = (
          process.env.ML_API_URL || 'http://127.0.0.1:8000'
        ).replace(/\/+$/, '');

        const response = await fetch(`${mlApiUrl}/predict`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            origin: cleanOrigin,
            destination: cleanDestination,
            bus_type: busType,
            distance_km: distance
          }),
          signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) {
          throw new Error(`ML API returned HTTP ${response.status}`);
        }

        const prediction = await response.json();

        if (
          prediction.success === true &&
          Number.isFinite(Number(prediction.predicted_fare_bdt)) &&
          Number(prediction.predicted_fare_bdt) > 0
        ) {
          const farePerPerson = Math.round(
            Number(prediction.predicted_fare_bdt)
          );

          const totalCost = farePerPerson * passengerCount;

          busEstimate.totalCost = totalCost;
          busEstimate.costPerPerson = farePerPerson;
          busEstimate.withinBudget = userBudget === null
            ? null
            : totalCost <= userBudget;
          busEstimate.fareSource = 'ml';
          busEstimate.busType = busType;
          busEstimate.modelStatus = prediction.model_status || 'unknown';
          busEstimate.avgErrorBdt = prediction.avg_error_bdt ?? null;

          mlPrediction = {
            success: true,
            busType,
            predictedFarePerPerson: farePerPerson,
            modelStatus: prediction.model_status || 'unknown',
            avgErrorBdt: prediction.avg_error_bdt ?? null,
            note: prediction.note || 'Experimental ML fare prediction.'
          };
        } else {
          mlUnavailable = true;
          console.warn('ML prediction unavailable:', prediction.message);
        }
      } catch (error) {
        mlUnavailable = true;
        console.warn('ML API unavailable:', error.message);
      }
    }

    estimates.sort((a, b) => a.totalCost - b.totalCost);

    const suitableEstimates = estimates.filter(option => option.suitable);

    const recommended = suitableEstimates.length === 0
      ? null
      : userBudget === null
        ? suitableEstimates[0]
        : suitableEstimates.find(option => option.totalCost <= userBudget) || suitableEstimates[0];

    let note;

    if (mlPrediction) {
      note = 'Bus fare uses an experimental ML prediction. Car and Microbus fares use sample rates. This is not a confirmed live fare.';
    } else if (mlUnavailable) {
      note = 'ML service unavailable. All displayed fares use sample rates, not live transport prices.';
    } else {
      note = 'Displayed fares use sample rates, not live transport prices.';
    }

    const savedEstimate = await TransportEstimate.create({
      user: req.user._id,
      origin: cleanOrigin,
      destination: cleanDestination,
      distanceKm: distance,
      passengers: passengerCount,
      budget: userBudget,
      busType,
      estimates,
      recommendation: recommended,
      mlPrediction,
      note
    });

    return res.json({
      success: true,
      estimateId: savedEstimate._id,
      savedAt: savedEstimate.createdAt,
      route: {
        origin: cleanOrigin,
        destination: cleanDestination,
        distanceKm: distance
      },
      passengers: passengerCount,
      budget: userBudget,
      estimates,
      recommendation: recommended,
      mlPrediction,
      note
    });
  } catch (error) {
    return handleError(res, error, 'Could not calculate transport cost.');
  }
});
// MODULE 1: Retrieve logged-in user's saved transport estimates
router.get('/estimates/mine', protect, async (req, res) => {
  try {
    const estimates = await TransportEstimate.find({
      user: req.user._id
    }).sort({ createdAt: -1 }).limit(50);

    return res.json({
      success: true,
      count: estimates.length,
      estimates
    });
  } catch (error) {
    return handleError(res, error, 'Could not load saved transport estimates.');
  }
});
// MODULE 2: Traveller submits a complaint
router.post('/complaints', protect, async (req, res) => {
  try {
    const { title, category, description, location } = req.body;

    if (![title, category, description, location].every(
      value => typeof value === 'string' && value.trim()
    )) {
      return res.status(400).json({
        success: false,
        message: 'Title, category, description and location are required.'
      });
    }

    const complaint = await Complaint.create({
      user: req.user._id,
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      location: location.trim()
    });

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      complaint
    });
  } catch (error) {
    return handleError(res, error, 'Could not submit complaint.');
  }
});

// Traveller views their own complaints
router.get('/complaints/mine', protect, async (req, res) => {
  try {
    const complaints = await Complaint.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    return res.json({ success: true, complaints });
  } catch (error) {
    return handleError(res, error, 'Could not load your complaints.');
  }
});

// Admin views all complaints
router.get('/admin/complaints', protect, adminOnly, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const complaints = await Complaint.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.json({ success: true, complaints });
  } catch (error) {
    return handleError(res, error, 'Could not load complaints.');
  }
});

// Admin updates complaint status
router.patch('/admin/complaints/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status, adminNote = '' } = req.body;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint status.'
      });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status, adminNote: String(adminNote).trim() },
      { new: true, runValidators: true }
    ).populate('user', 'name email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Complaint updated successfully.',
      complaint
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid complaint ID.' });
    }
    return handleError(res, error, 'Could not update complaint.');
  }
});

// Traveller submits an incident report
router.post('/incidents', protect, async (req, res) => {
  try {
    const { incidentType, description, location, incidentDate } = req.body;

    if (![incidentType, description, location, incidentDate].every(
      value => typeof value === 'string' && value.trim()
    )) {
      return res.status(400).json({
        success: false,
        message: 'Incident type, description, location and date are required.'
      });
    }

    const parsedDate = new Date(incidentDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid incident date.'
      });
    }

    const incident = await IncidentReport.create({
      user: req.user._id,
      incidentType: incidentType.trim(),
      description: description.trim(),
      location: location.trim(),
      incidentDate: parsedDate
    });

    return res.status(201).json({
      success: true,
      message: 'Incident report submitted successfully.',
      incident
    });
  } catch (error) {
    return handleError(res, error, 'Could not submit incident report.');
  }
});

// Traveller views their own incident reports
router.get('/incidents/mine', protect, async (req, res) => {
  try {
    const incidents = await IncidentReport.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    return res.json({ success: true, incidents });
  } catch (error) {
    return handleError(res, error, 'Could not load your incident reports.');
  }
});

// Admin views all incident reports
router.get('/admin/incidents', protect, adminOnly, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const incidents = await IncidentReport.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.json({ success: true, incidents });
  } catch (error) {
    return handleError(res, error, 'Could not load incident reports.');
  }
});

// Admin updates incident report status
router.patch('/admin/incidents/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status, adminNote = '' } = req.body;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid incident status.'
      });
    }

    const incident = await IncidentReport.findByIdAndUpdate(
      req.params.id,
      { status, adminNote: String(adminNote).trim() },
      { new: true, runValidators: true }
    ).populate('user', 'name email');

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: 'Incident report not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Incident report updated successfully.',
      incident
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid incident ID.' });
    }
    return handleError(res, error, 'Could not update incident report.');
  }
});

// MODULE 3 and MODULE 4
router.use(module3Routes);
router.use(module4Routes);

export default router;
