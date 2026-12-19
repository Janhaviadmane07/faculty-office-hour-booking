const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  bookSlot,
  cancelBooking,
  updateAppointmentStatus,
  getMyBookings,
  getFacultyAppointments,
} = require('../controllers/appointmentController');

const router = express.Router();

router.post('/book-slot', protect, authorize('student'), bookSlot);
router.put('/cancel-booking/:id', protect, cancelBooking);
router.get('/my-bookings', protect, authorize('student'), getMyBookings);
router.get('/faculty/appointments', protect, authorize('faculty'), getFacultyAppointments);
router.put('/faculty/appointments/:id/status', protect, authorize('faculty'), updateAppointmentStatus);

module.exports = router;
