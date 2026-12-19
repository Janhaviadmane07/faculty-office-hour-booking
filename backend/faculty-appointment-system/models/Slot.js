const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true }, // e.g. 2026-07-13
    startTime: { type: String, required: true }, // "10:00"
    endTime: { type: String, required: true },   // "10:30"
    isBooked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent a faculty member from creating the exact same slot twice
slotSchema.index({ faculty: 1, date: 1, startTime: 1, endTime: 1 }, { unique: true });

module.exports = mongoose.model('Slot', slotSchema);
