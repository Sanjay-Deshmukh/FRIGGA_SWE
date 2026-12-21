const mongoose = require('mongoose');

const EVENT_CATEGORIES = [
  'Technology',
  'Music',
  'Sports',
  'Business',
  'Education',
  'Entertainment',
  'Arts',
  'Health',
  'Networking',
  'Other',
];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid event category',
      },
    },
    image: {
      type: String,
      trim: true,
      default: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be in HH:mm format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be in HH:mm format'],
    },
    location: {
      type: String,
      required: [true, 'Venue/location is required'],
      trim: true,
      maxlength: [200, 'Venue cannot exceed 200 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
    },
    capacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [100000, 'Capacity cannot exceed 100,000'],
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Organizer is required'],
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

eventSchema.virtual('availableSeats').get(function getAvailableSeats() {
  return Math.max(0, (this.capacity || 0) - (this.registeredCount || 0));
});

eventSchema.virtual('isFull').get(function getIsFull() {
  return (this.registeredCount || 0) >= (this.capacity || 0);
});

eventSchema.virtual('isPast').get(function getIsPast() {
  const endDateTime = combineDateAndTime(this.date, this.endTime);
  return endDateTime ? endDateTime.getTime() < Date.now() : false;
});

function combineDateAndTime(dateValue, timeStr) {
  if (!dateValue) return null;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  const result = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (typeof timeStr === 'string' && /^\d{2}:\d{2}$/.test(timeStr)) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    result.setHours(hours, minutes, 59, 999);
  } else {
    result.setHours(23, 59, 59, 999);
  }
  return result;
}

eventSchema.index({ date: 1, category: 1 });
eventSchema.index({ organizer: 1 });
eventSchema.index({ title: 'text', description: 'text', city: 'text', location: 'text' });

const Event = mongoose.model('Event', eventSchema);
Event.CATEGORIES = EVENT_CATEGORIES;
Event.combineDateAndTime = combineDateAndTime;

module.exports = Event;
