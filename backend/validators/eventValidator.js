const { body } = require('express-validator');
const Event = require('../models/Event');
const { handleValidation } = require('./authValidator');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const eventFieldsValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Event title is required')
    .isLength({ min: 3, max: 120 })
    .withMessage('Event title must be between 3 and 120 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Event description is required')
    .isLength({ min: 20, max: 4000 })
    .withMessage('Description must be between 20 and 4000 characters'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(Event.CATEGORIES)
    .withMessage(`Category must be one of: ${Event.CATEGORIES.join(', ')}`),
  body('date')
    .notEmpty()
    .withMessage('Event date is required')
    .isISO8601()
    .withMessage('Please provide a valid date'),
  body('startTime')
    .trim()
    .notEmpty()
    .withMessage('Start time is required')
    .matches(timeRegex)
    .withMessage('Start time must be in HH:mm format'),
  body('endTime')
    .trim()
    .notEmpty()
    .withMessage('End time is required')
    .matches(timeRegex)
    .withMessage('End time must be in HH:mm format')
    .custom((value, { req }) => {
      if (req.body.startTime && value <= req.body.startTime) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Venue/location is required')
    .isLength({ max: 200 })
    .withMessage('Venue cannot exceed 200 characters'),
  body('city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ max: 100 })
    .withMessage('City cannot exceed 100 characters'),
  body('image')
    .optional({ values: 'falsy' })
    .trim()
    .custom(isValidHttpUrl)
    .withMessage('Image must be a valid http or https URL'),
  body('capacity')
    .notEmpty()
    .withMessage('Maximum capacity is required')
    .isInt({ min: 1, max: 100000 })
    .withMessage('Capacity must be a whole number between 1 and 100,000')
    .toInt(),
];

const createEventValidation = [
  ...eventFieldsValidation,
  body('date').custom((value, { req }) => {
    const endDateTime = Event.combineDateAndTime(value, req.body.endTime || '23:59');
    if (endDateTime && endDateTime.getTime() < Date.now()) {
      throw new Error('Event date and time must be in the future');
    }
    return true;
  }),
  handleValidation,
];

const updateEventValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Event title must be between 3 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20, max: 4000 })
    .withMessage('Description must be between 20 and 4000 characters'),
  body('category')
    .optional()
    .trim()
    .isIn(Event.CATEGORIES)
    .withMessage(`Category must be one of: ${Event.CATEGORIES.join(', ')}`),
  body('date').optional().isISO8601().withMessage('Please provide a valid date'),
  body('startTime')
    .optional()
    .trim()
    .matches(timeRegex)
    .withMessage('Start time must be in HH:mm format'),
  body('endTime')
    .optional()
    .trim()
    .matches(timeRegex)
    .withMessage('End time must be in HH:mm format'),
  body('location')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Venue/location cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Venue cannot exceed 200 characters'),
  body('city')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('City cannot be empty')
    .isLength({ max: 100 })
    .withMessage('City cannot exceed 100 characters'),
  body('image')
    .optional({ values: 'falsy' })
    .trim()
    .custom(isValidHttpUrl)
    .withMessage('Image must be a valid http or https URL'),
  body('capacity')
    .optional()
    .isInt({ min: 1, max: 100000 })
    .withMessage('Capacity must be a whole number between 1 and 100,000')
    .toInt(),
  handleValidation,
];

module.exports = {
  createEventValidation,
  updateEventValidation,
};
