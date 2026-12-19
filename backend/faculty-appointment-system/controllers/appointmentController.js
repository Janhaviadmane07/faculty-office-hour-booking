const Slot = require('../models/Slot');
const Appointment = require('../models/Appointment');

// @route POST /api/book-slot  (student only)
const bookSlot = async (req, res) => {
  try {
    const { slotId, reason } = req.body;
    if (!slotId) {
      return res.status(400).json({ message: 'slotId is required' });
    }

    const slot = await Slot.findOne({ _id: slotId, isBooked: false });
    if (!slot) {
      return res.status(409).json({ message: 'Slot is no longer available' });
    }

    slot.isBooked = true;
    await slot.save();

    try {
      const appointment = await Appointment.create({
        student: req.user._id,
        faculty: slot.faculty,
        slot: slot._id,
        reason,
        status: 'pending',
      });

      res.status(201).json(appointment);
    } catch (error) {
      slot.isBooked = false;
      await slot.save();
      throw error;
    }
  } catch (error) {
    res.status(500).json({ message: 'Failed to book slot', error: error.message });
  }
};

// @route PUT /api/cancel-booking/:id  (student or faculty)
const cancelBooking = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    const isOwnerStudent = appointment.student.toString() === req.user._id.toString();
    const isOwnerFaculty = appointment.faculty.toString() === req.user._id.toString();
    if (!isOwnerStudent && !isOwnerFaculty && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }

    if (['cancelled', 'completed'].includes(appointment.status)) {
      return res.status(400).json({ message: `Appointment is already ${appointment.status}` });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    // Free up the slot again
    await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false });

    res.status(200).json({ message: 'Appointment cancelled', appointment });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel appointment', error: error.message });
  }
};

// @route PUT /api/faculty/appointments/:id/status  (faculty only - approve/reject/complete)
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body; // 'approved' | 'rejected' | 'completed'
    const allowed = ['approved', 'rejected', 'completed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `status must be one of: ${allowed.join(', ')}` });
    }

    const appointment = await Appointment.findOne({ _id: req.params.id, faculty: req.user._id });
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    appointment.status = status;
    await appointment.save();

    // If rejected, free the slot back up for other students
    if (status === 'rejected') {
      await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false });
    }

    res.status(200).json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update appointment', error: error.message });
  }
};

// @route GET /api/my-bookings  (student only)
const getMyBookings = async (req, res) => {
  try {
    const appointments = await Appointment.find({ student: req.user._id })
      .populate('faculty', 'name department specialization')
      .populate('slot')
      .sort({ createdAt: -1 });

    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

// @route GET /api/faculty/appointments  (faculty only)
const getFacultyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ faculty: req.user._id })
      .populate('student', 'name email semester')
      .populate('slot')
      .sort({ createdAt: -1 });

    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

module.exports = {
  bookSlot,
  cancelBooking,
  updateAppointmentStatus,
  getMyBookings,
  getFacultyAppointments,
};
