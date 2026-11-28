
import express from 'express';
import { protect } from '../../middleware/authMiddleware.js';

const router = express.Router();

// Transport options and estimated rates in BDT
const VEHICLES = [
  {
    type: 'bus',
    name: 'Bus',
    ratePerKm: 8,
    baseFare: 50,
    capacity: 40
  },
  {
    type: 'car',
    name: 'Car',
    ratePerKm: 25,
    baseFare: 150,
    capacity: 4
  },
  {
    type: 'microbus',
    name: 'Microbus',
    ratePerKm: 30,
    baseFare: 200,
    capacity: 12
  }
];

// Feature status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    feature: 'feature4',
    assignedMember: 'Member 4',
    gitBranch: 'feature/member-4',
    status: 'Transport Cost Estimation API is ready',
    timestamp: new Date().toISOString()
  });
});

// Protected example endpoint
router.get('/data', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Hello from Feature 4!',
    user: {
      id: req.user._id,
      name: req.user.name
    },
    data: []
  });
});

// Transport cost estimation
router.post('/estimate', (req, res) => {
  try {
    const { origin, destination, distanceKm, passengers, budget } = req.body;

    if (
      !origin ||
      !destination ||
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

    const distance = Number(distanceKm);
    const passengerCount = Number(passengers);
    const userBudget = budget === undefined || budget === ''
      ? null
      : Number(budget);

    if (userBudget !== null && (!Number.isFinite(userBudget) || userBudget < 0)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid budget.'
      });
    }

    const estimates = VEHICLES
      .filter(vehicle => passengerCount <= vehicle.capacity)
      .map(vehicle => {
        const totalCost = vehicle.baseFare + (distance * vehicle.ratePerKm);

        return {
          vehicle: vehicle.name,
          type: vehicle.type,
          distanceKm: distance,
          passengers: passengerCount,
          totalCost: Math.round(totalCost),
          costPerPerson: Math.round(totalCost / passengerCount),
          capacity: vehicle.capacity,
          withinBudget: userBudget === null ? null : totalCost <= userBudget
        };
      })
      .sort((a, b) => a.totalCost - b.totalCost);

    if (estimates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No available vehicle can accommodate this number of passengers.'
      });
    }

    const recommended = userBudget === null
      ? estimates[0]
      : estimates.find(option => option.totalCost <= userBudget) || estimates[0];

    res.json({
      success: true,
      route: {
        origin,
        destination,
        distanceKm: distance
      },
      passengers: passengerCount,
      budget: userBudget,
      estimates,
      recommendation: recommended,
      note: 'These are sample estimated fares, not live transport prices.'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Could not calculate transport cost.',
      error: error.message
    });
  }
});

export default router;
