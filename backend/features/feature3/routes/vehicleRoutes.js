import express from 'express';
import { protect } from '../../../middleware/authMiddleware.js';
import {
  getVehicleTypes,
  getBookingLocations,
  getFareQuote,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking
} from '../controllers/vehicleBookingController.js';

/**
 * Module 3 — Vehicle Booking System routes
 * Mounted at /api/feature3
 */
const router = express.Router();

router.get('/vehicles/types', getVehicleTypes);
router.get('/vehicles/locations', getBookingLocations);
router.post('/vehicles/quote', protect, getFareQuote); // uses OSRM external API
router.get('/vehicles/bookings', protect, getMyBookings);
router.post('/vehicles/bookings', protect, createBooking);
router.get('/vehicles/bookings/:id', protect, getBookingById);
router.patch('/vehicles/bookings/:id/cancel', protect, cancelBooking);

export default router;
