const mongoose = require('mongoose');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');
const { formatEventResponse } = require('./eventController');

// @desc    RSVP to an event (atomic seat reservation prevents overbooking)
// @route   POST /api/rsvps/:eventId
// @access  Private
const createRsvp = async (req, res, next) => {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid event ID format.',
    });
  }

  let seatReserved = false;

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const endDateTime = Event.combineDateAndTime(event.date, event.endTime);
    if (endDateTime && endDateTime.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot RSVP to an event that has already ended.',
      });
    }

    const existingRsvp = await RSVP.findOne({
      user: req.user._id,
      event: eventId,
    });

    if (existingRsvp && existingRsvp.status === 'confirmed') {
      return res.status(409).json({
        success: false,
        message: 'You have already registered for this event.',
      });
    }

    // Atomically increment registeredCount only if a seat is still available.
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        $expr: { $lt: ['$registeredCount', '$capacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    ).populate('organizer', 'name email role');

    if (!reservedEvent) {
      return res.status(400).json({
        success: false,
        message: 'This event has reached maximum capacity.',
      });
    }
    seatReserved = true;

    let rsvp;
    if (existingRsvp) {
      rsvp = await RSVP.findOneAndUpdate(
        { _id: existingRsvp._id, status: 'cancelled' },
        { $set: { status: 'confirmed' } },
        { new: true }
      );
      if (!rsvp) {
        // Concurrent request already confirmed this user's RSVP; roll back seat.
        await Event.findOneAndUpdate(
          { _id: eventId, registeredCount: { $gt: 0 } },
          { $inc: { registeredCount: -1 } }
        );
        seatReserved = false;
        return res.status(409).json({
          success: false,
          message: 'You have already registered for this event.',
        });
      }
    } else {
      try {
        rsvp = await RSVP.create({
          user: req.user._id,
          event: eventId,
          status: 'confirmed',
        });
      } catch (createErr) {
        if (createErr.code === 11000) {
          await Event.findOneAndUpdate(
            { _id: eventId, registeredCount: { $gt: 0 } },
            { $inc: { registeredCount: -1 } }
          );
          seatReserved = false;
          return res.status(409).json({
            success: false,
            message: 'You have already registered for this event.',
          });
        }
        throw createErr;
      }
    }

    return res.status(201).json({
      success: true,
      message: 'RSVP confirmed! Your seat has been reserved.',
      data: {
        rsvp,
        event: formatEventResponse(reservedEvent, 'confirmed'),
      },
    });
  } catch (error) {
    if (seatReserved) {
      await Event.findOneAndUpdate(
        { _id: eventId, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      ).catch(() => {});
    }
    next(error);
  }
};

// @desc    Cancel an existing RSVP and atomically release the seat
// @route   DELETE /api/rsvps/:eventId
// @access  Private
const cancelRsvp = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const rsvp = await RSVP.findOneAndUpdate(
      { user: req.user._id, event: eventId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { new: true }
    );

    if (!rsvp) {
      const eventExists = await Event.exists({ _id: eventId });
      if (!eventExists) {
        return res.status(404).json({
          success: false,
          message: 'Event not found.',
        });
      }
      return res.status(404).json({
        success: false,
        message: 'No active RSVP found for this event.',
      });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      { _id: eventId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } },
      { new: true }
    ).populate('organizer', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Your RSVP has been cancelled and the seat has been released.',
      data: {
        rsvp,
        event: updatedEvent ? formatEventResponse(updatedEvent, 'cancelled') : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's RSVPs and dashboard statistics
// @route   GET /api/rsvps/my-events
// @access  Private
const getMyRsvps = async (req, res, next) => {
  try {
    const rsvps = await RSVP.find({ user: req.user._id })
      .populate({
        path: 'event',
        populate: { path: 'organizer', select: 'name email role' },
      })
      .sort({ updatedAt: -1 });

    const now = Date.now();
    let totalRegistered = 0;
    let upcomingEvents = 0;
    let completedEvents = 0;
    let cancelledRsvps = 0;

    const validRsvps = rsvps
      .filter((item) => Boolean(item.event))
      .map((item) => {
        const formattedEvent = formatEventResponse(item.event, item.status);
        const endDateTime = Event.combineDateAndTime(item.event.date, item.event.endTime);
        const isCompleted = endDateTime ? endDateTime.getTime() < now : false;

        if (item.status === 'confirmed') {
          totalRegistered += 1;
          if (isCompleted) completedEvents += 1;
          else upcomingEvents += 1;
        } else if (item.status === 'cancelled') {
          cancelledRsvps += 1;
        }

        return {
          _id: item._id,
          status: item.status,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          isCompleted,
          event: formattedEvent,
        };
      });

    return res.status(200).json({
      success: true,
      data: {
        rsvps: validRsvps,
        stats: {
          totalRegistered,
          upcomingEvents,
          completedEvents,
          cancelledRsvps,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get registered attendees for an event
// @route   GET /api/events/:eventId/attendees
// @access  Private (organizer owner, admin)
const getEventAttendees = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(eventId).populate('organizer', 'name email role');
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const isOwner = event.organizer._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view attendees for this event.',
      });
    }

    const rsvps = await RSVP.find({ event: eventId })
      .populate('user', 'name email role createdAt')
      .sort({ createdAt: -1 });

    const attendees = rsvps
      .filter((r) => r.user && r.status === 'confirmed')
      .map((r) => ({
        _id: r._id,
        status: r.status,
        registeredAt: r.updatedAt || r.createdAt,
        user: r.user,
      }));

    const cancelledCount = rsvps.filter((r) => r.status === 'cancelled').length;

    return res.status(200).json({
      success: true,
      data: {
        event: formatEventResponse(event),
        attendees,
        summary: {
          confirmedCount: attendees.length,
          cancelledCount,
          capacity: event.capacity,
          availableSeats: Math.max(0, event.capacity - event.registeredCount),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRsvp,
  cancelRsvp,
  getMyRsvps,
  getEventAttendees,
};
