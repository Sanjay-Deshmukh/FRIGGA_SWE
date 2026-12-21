const express = require('express');
const {
  getPlatformStats,
  getMyManagedEvents,
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { getEventAttendees } = require('../controllers/rsvpController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { createEventValidation, updateEventValidation } = require('../validators/eventValidator');

const router = express.Router();

router.get('/stats', getPlatformStats);
router.get('/mine', protect, authorize('organizer', 'admin'), getMyManagedEvents);

router.get('/', optionalAuth, getEvents);
router.post('/', protect, authorize('organizer', 'admin'), createEventValidation, createEvent);

router.get('/:eventId/attendees', protect, authorize('organizer', 'admin'), getEventAttendees);

router.get('/:id', optionalAuth, getEventById);
router.put('/:id', protect, authorize('organizer', 'admin'), updateEventValidation, updateEvent);
router.delete('/:id', protect, authorize('organizer', 'admin'), deleteEvent);

module.exports = router;
