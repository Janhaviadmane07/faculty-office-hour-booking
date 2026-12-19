const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  createSlot,
  getMySlots,
  updateSlot,
  deleteSlot,
  getAvailableSlots,
} = require('../controllers/slotController');

const router = express.Router();

router.get('/available-slots', protect, getAvailableSlots);
router.post('/faculty/slots', protect, authorize('faculty'), createSlot);
router.get('/faculty/slots', protect, authorize('faculty'), getMySlots);
router.put('/faculty/slots/:id', protect, authorize('faculty'), updateSlot);
router.delete('/faculty/slots/:id', protect, authorize('faculty'), deleteSlot);

module.exports = router;
