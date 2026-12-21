const express = require('express');
const { createRsvp, cancelRsvp, getMyRsvps } = require('../controllers/rsvpController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/my-events', protect, getMyRsvps);
router.post('/:eventId', protect, createRsvp);
router.delete('/:eventId', protect, cancelRsvp);

module.exports = router;
