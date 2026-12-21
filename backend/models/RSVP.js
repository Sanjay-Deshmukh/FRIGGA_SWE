const mongoose = require('mongoose');

const rsvpSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['confirmed', 'cancelled'],
        message: 'RSVP status must be confirmed or cancelled',
      },
      default: 'confirmed',
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate RSVP rows for the same user and event; re-registrations
// reactivate the existing cancelled document atomically.
rsvpSchema.index({ user: 1, event: 1 }, { unique: true });
rsvpSchema.index({ event: 1, status: 1 });
rsvpSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('RSVP', rsvpSchema);
