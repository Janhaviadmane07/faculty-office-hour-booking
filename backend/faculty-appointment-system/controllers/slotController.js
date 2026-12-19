const Slot = require('../models/Slot');

// @route POST /api/faculty/slots  (faculty only)
const createSlot = async (req, res) => {
  try {
    const { date, startTime, endTime } = req.body;
    if (!date || !startTime || !endTime) {
      return res.status(400).json({ message: 'date, startTime and endTime are required' });
    }

    const slot = await Slot.create({
      faculty: req.user._id,
      date,
      startTime,
      endTime,
    });

    res.status(201).json(slot);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This exact slot already exists' });
    }
    res.status(500).json({ message: 'Failed to create slot', error: error.message });
  }
};

// @route GET /api/faculty/slots  (faculty only - see own slots)
const getMySlots = async (req, res) => {
  try {
    const slots = await Slot.find({ faculty: req.user._id }).sort({ date: 1, startTime: 1 });
    res.status(200).json(slots);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch slots', error: error.message });
  }
};

// @route PUT /api/faculty/slots/:id  (faculty only)
const updateSlot = async (req, res) => {
  try {
    const slot = await Slot.findOne({ _id: req.params.id, faculty: req.user._id });
    if (!slot) return res.status(404).json({ message: 'Slot not found' });

    if (slot.isBooked) {
      return res.status(400).json({ message: 'Cannot edit a slot that is already booked' });
    }

    const { date, startTime, endTime } = req.body;
    if (date) slot.date = date;
    if (startTime) slot.startTime = startTime;
    if (endTime) slot.endTime = endTime;

    await slot.save();
    res.status(200).json(slot);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update slot', error: error.message });
  }
};

// @route DELETE /api/faculty/slots/:id  (faculty only)
const deleteSlot = async (req, res) => {
  try {
    const slot = await Slot.findOne({ _id: req.params.id, faculty: req.user._id });
    if (!slot) return res.status(404).json({ message: 'Slot not found' });

    if (slot.isBooked) {
      return res.status(400).json({ message: 'Cannot delete a slot that is already booked' });
    }

    await slot.deleteOne();
    res.status(200).json({ message: 'Slot deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete slot', error: error.message });
  }
};

// @route GET /api/available-slots?facultyId=&date=  (students/anyone logged in)
const getAvailableSlots = async (req, res) => {
  try {
    const { facultyId, date } = req.query;
    const filter = { isBooked: false };
    if (facultyId) filter.faculty = facultyId;
    if (date) filter.date = new Date(date);

    const slots = await Slot.find(filter)
      .populate('faculty', 'name department specialization')
      .sort({ date: 1, startTime: 1 });

    res.status(200).json(slots);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch available slots', error: error.message });
  }
};

module.exports = { createSlot, getMySlots, updateSlot, deleteSlot, getAvailableSlots };
