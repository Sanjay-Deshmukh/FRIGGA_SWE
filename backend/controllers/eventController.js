const mongoose = require('mongoose');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');
const User = require('../models/User');

const DEFAULT_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatEventResponse = (eventDoc, userRsvpStatus = null) => {
  const obj = typeof eventDoc.toJSON === 'function' ? eventDoc.toJSON() : { ...eventDoc };
  const capacity = obj.capacity || 0;
  const registeredCount = obj.registeredCount || 0;
  obj.availableSeats = Math.max(0, capacity - registeredCount);
  obj.isFull = registeredCount >= capacity;
  const endDateTime = Event.combineDateAndTime(obj.date, obj.endTime);
  obj.isPast = endDateTime ? endDateTime.getTime() < Date.now() : false;
  if (userRsvpStatus !== undefined) {
    obj.userRsvpStatus = userRsvpStatus;
  }
  return obj;
};

// @desc    Get public platform statistics
// @route   GET /api/events/stats
// @access  Public
const getPlatformStats = async (_req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [totalEvents, upcomingEvents, totalRsvps, totalOrganizers, cities] = await Promise.all([
      Event.countDocuments(),
      Event.countDocuments({ date: { $gte: startOfToday } }),
      RSVP.countDocuments({ status: 'confirmed' }),
      User.countDocuments({ role: { $in: ['organizer', 'admin'] } }),
      Event.distinct('city'),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalEvents,
        upcomingEvents,
        totalRsvps,
        totalOrganizers,
        totalCities: cities.length,
        categories: Event.CATEGORIES,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get events managed by logged-in organizer (or all events for admin)
// @route   GET /api/events/mine
// @access  Private (organizer, admin)
const getMyManagedEvents = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { organizer: req.user._id };

    const events = await Event.find(filter)
      .populate('organizer', 'name email role')
      .sort({ date: 1, startTime: 1 });

    const now = Date.now();
    let totalRegistrations = 0;
    let upcomingEvents = 0;
    let totalAvailableSeats = 0;

    const formatted = events.map((event) => {
      const item = formatEventResponse(event);
      totalRegistrations += item.registeredCount || 0;
      const endDateTime = Event.combineDateAndTime(item.date, item.endTime);
      if (endDateTime && endDateTime.getTime() >= now) {
        upcomingEvents += 1;
        totalAvailableSeats += item.availableSeats;
      }
      return item;
    });

    return res.status(200).json({
      success: true,
      data: {
        events: formatted,
        stats: {
          totalEvents: formatted.length,
          totalRegistrations,
          upcomingEvents,
          totalAvailableSeats,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all events with search, filters, sorting, and pagination
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      date = '',
      sort = 'date_asc',
      timeframe = 'upcoming',
      page = '1',
      limit = '9',
    } = req.query;

    const query = {};

    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { title: pattern },
        { description: pattern },
        { city: pattern },
        { location: pattern },
      ];
    }

    if (category && category !== 'All' && Event.CATEGORIES.includes(category)) {
      query.category = category;
    }

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split('-').map(Number);
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
      const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);
      query.date = { $gte: startOfDay, $lte: endOfDay };
    } else if (timeframe === 'upcoming') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      query.date = { $gte: startOfToday };
    } else if (timeframe === 'past') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      query.date = { $lt: startOfToday };
    }

    let sortObj = { date: 1, startTime: 1 };
    if (sort === 'date_desc') sortObj = { date: -1, startTime: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };
    else if (sort === 'popular') sortObj = { registeredCount: -1, date: 1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [events, total] = await Promise.all([
      Event.find(query)
        .populate('organizer', 'name email role')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Event.countDocuments(query),
    ]);

    let rsvpStatusMap = {};
    if (req.user && events.length > 0) {
      const eventIds = events.map((e) => e._id);
      const userRsvps = await RSVP.find({
        user: req.user._id,
        event: { $in: eventIds },
      }).select('event status');
      rsvpStatusMap = userRsvps.reduce((acc, item) => {
        acc[item.event.toString()] = item.status;
        return acc;
      }, {});
    }

    const formatted = events.map((e) =>
      formatEventResponse(e, rsvpStatusMap[e._id.toString()] || null)
    );
    const pages = Math.max(1, Math.ceil(total / limitNum));

    return res.status(200).json({
      success: true,
      data: {
        events: formatted,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages,
          hasMore: pageNum < pages,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event by ID
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(id).populate('organizer', 'name email role createdAt');
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    let userRsvpStatus = null;
    if (req.user) {
      const rsvp = await RSVP.findOne({ user: req.user._id, event: event._id }).select('status');
      userRsvpStatus = rsvp ? rsvp.status : null;
    }

    return res.status(200).json({
      success: true,
      data: {
        event: formatEventResponse(event, userRsvpStatus),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (organizer, admin)
const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      image,
      date,
      startTime,
      endTime,
      location,
      city,
      capacity,
    } = req.body;

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category,
      image: image && image.trim() ? image.trim() : DEFAULT_EVENT_IMAGE,
      date: new Date(date),
      startTime,
      endTime,
      location: location.trim(),
      city: city.trim(),
      capacity: Number(capacity),
      registeredCount: 0,
      organizer: req.user._id,
    });

    await event.populate('organizer', 'name email role');

    return res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: {
        event: formatEventResponse(event, null),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (organizer owner, admin)
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to modify this event.',
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'image',
      'date',
      'startTime',
      'endTime',
      'location',
      'city',
      'capacity',
    ];

    const nextStartTime = req.body.startTime ?? event.startTime;
    const nextEndTime = req.body.endTime ?? event.endTime;
    if (nextEndTime <= nextStartTime) {
      return res.status(400).json({
        success: false,
        message: 'End time must be after start time.',
      });
    }

    if (req.body.capacity !== undefined && Number(req.body.capacity) < event.registeredCount) {
      return res.status(400).json({
        success: false,
        message: `Capacity cannot be less than current registered attendees (${event.registeredCount}).`,
      });
    }

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'date') {
          event.date = new Date(req.body.date);
        } else if (field === 'image') {
          event.image = req.body.image && req.body.image.trim() ? req.body.image.trim() : DEFAULT_EVENT_IMAGE;
        } else if (field === 'capacity') {
          event.capacity = Number(req.body.capacity);
        } else {
          event[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
        }
      }
    }

    await event.save();
    await event.populate('organizer', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      data: {
        event: formatEventResponse(event),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an event and its associated RSVPs
// @route   DELETE /api/events/:id
// @access  Private (organizer owner, admin)
const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this event.',
      });
    }

    await RSVP.deleteMany({ event: event._id });
    await Event.findByIdAndDelete(event._id);

    return res.status(200).json({
      success: true,
      message: 'Event and associated RSVPs deleted successfully.',
      data: { id: event._id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlatformStats,
  getMyManagedEvents,
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  formatEventResponse,
};
