import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from './Modal';
import { EVENT_CATEGORIES, FALLBACK_EVENT_IMAGE, toDateInputValue } from '../utils/format';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Technology',
  date: '',
  startTime: '10:00',
  endTime: '12:00',
  location: '',
  city: '',
  image: '',
  capacity: 50,
};

export default function EventFormModal({ isOpen, onClose, onSubmit, initialEvent = null, saving = false }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(initialEvent);

  useEffect(() => {
    if (isOpen) {
      if (initialEvent) {
        setForm({
          title: initialEvent.title || '',
          description: initialEvent.description || '',
          category: initialEvent.category || 'Technology',
          date: toDateInputValue(initialEvent.date),
          startTime: initialEvent.startTime || '10:00',
          endTime: initialEvent.endTime || '12:00',
          location: initialEvent.location || '',
          city: initialEvent.city || '',
          image: initialEvent.image || '',
          capacity: initialEvent.capacity || 50,
        });
      } else {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 3);
        setForm({
          ...EMPTY_FORM,
          date: tomorrow.toISOString().split('T')[0],
        });
      }
      setErrors({});
    }
  }, [isOpen, initialEvent]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    }
    if (!form.description.trim() || form.description.trim().length < 20) {
      nextErrors.description = 'Description must be at least 20 characters.';
    }
    if (!form.date) {
      nextErrors.date = 'Event date is required.';
    } else if (!isEditing) {
      const [y, m, d] = form.date.split('-').map(Number);
      const [hh, mm] = (form.endTime || '23:59').split(':').map(Number);
      const eventEnd = new Date(y, m - 1, d, hh, mm, 59);
      if (eventEnd.getTime() < Date.now()) {
        nextErrors.date = 'Event date and time must be in the future.';
      }
    }
    if (!form.startTime) nextErrors.startTime = 'Start time is required.';
    if (!form.endTime) nextErrors.endTime = 'End time is required.';
    else if (form.startTime && form.endTime <= form.startTime) {
      nextErrors.endTime = 'End time must be after start time.';
    }
    if (!form.location.trim()) nextErrors.location = 'Venue/location is required.';
    if (!form.city.trim()) nextErrors.city = 'City is required.';

    const cap = Number(form.capacity);
    if (!Number.isInteger(cap) || cap < 1) {
      nextErrors.capacity = 'Capacity must be a whole number of at least 1.';
    } else if (isEditing && cap < (initialEvent?.registeredCount || 0)) {
      nextErrors.capacity = `Cannot be less than current registrations (${initialEvent.registeredCount}).`;
    }

    if (form.image.trim()) {
      try {
        const u = new URL(form.image.trim());
        if (!['http:', 'https:'].includes(u.protocol)) {
          nextErrors.image = 'Image URL must start with http:// or https://';
        }
      } catch {
        nextErrors.image = 'Please enter a valid URL.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      city: form.city.trim(),
      image: form.image.trim(),
      capacity: Number(form.capacity),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Event' : 'Create New Event'}
      description={
        isEditing
          ? 'Update your event details. Changes reflect immediately for all attendees.'
          : 'Publish a new event so attendees can discover it and RSVP.'
      }
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="event-title" className="label-text">
            Event Title *
          </label>
          <input
            id="event-title"
            name="title"
            type="text"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g., React & AI Engineering Summit 2027"
            className="input-field"
          />
          {errors.title ? <p className="mt-1 text-xs text-rose-600">{errors.title}</p> : null}
        </div>

        <div>
          <label htmlFor="event-description" className="label-text">
            Description *
          </label>
          <textarea
            id="event-description"
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="Share what attendees can expect, speakers, schedule, and highlights..."
            className="input-field resize-y"
          />
          <div className="mt-1 flex items-center justify-between text-xs">
            {errors.description ? (
              <span className="text-rose-600">{errors.description}</span>
            ) : (
              <span className="text-slate-400">Minimum 20 characters</span>
            )}
            <span className="text-slate-400">{form.description.length}/4000</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="event-category" className="label-text">
              Category *
            </label>
            <select
              id="event-category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className="input-field"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="event-capacity" className="label-text">
              Maximum Capacity *
            </label>
            <input
              id="event-capacity"
              name="capacity"
              type="number"
              min={isEditing ? Math.max(1, initialEvent?.registeredCount || 1) : 1}
              max={100000}
              value={form.capacity}
              onChange={handleChange}
              className="input-field"
            />
            {errors.capacity ? (
              <p className="mt-1 text-xs text-rose-600">{errors.capacity}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="event-date" className="label-text">
              Date *
            </label>
            <input
              id="event-date"
              name="date"
              type="date"
              value={form.date}
              onChange={handleChange}
              className="input-field"
            />
            {errors.date ? <p className="mt-1 text-xs text-rose-600">{errors.date}</p> : null}
          </div>
          <div>
            <label htmlFor="event-startTime" className="label-text">
              Start Time *
            </label>
            <input
              id="event-startTime"
              name="startTime"
              type="time"
              value={form.startTime}
              onChange={handleChange}
              className="input-field"
            />
            {errors.startTime ? (
              <p className="mt-1 text-xs text-rose-600">{errors.startTime}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="event-endTime" className="label-text">
              End Time *
            </label>
            <input
              id="event-endTime"
              name="endTime"
              type="time"
              value={form.endTime}
              onChange={handleChange}
              className="input-field"
            />
            {errors.endTime ? <p className="mt-1 text-xs text-rose-600">{errors.endTime}</p> : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="event-location" className="label-text">
              Venue / Location *
            </label>
            <input
              id="event-location"
              name="location"
              type="text"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g., Apex Convention Hall"
              className="input-field"
            />
            {errors.location ? (
              <p className="mt-1 text-xs text-rose-600">{errors.location}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="event-city" className="label-text">
              City *
            </label>
            <input
              id="event-city"
              name="city"
              type="text"
              value={form.city}
              onChange={handleChange}
              placeholder="e.g., Bengaluru"
              className="input-field"
            />
            {errors.city ? <p className="mt-1 text-xs text-rose-600">{errors.city}</p> : null}
          </div>
        </div>

        <div>
          <label htmlFor="event-image" className="label-text">
            Event Banner Image URL <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="event-image"
            name="image"
            type="url"
            value={form.image}
            onChange={handleChange}
            placeholder="https://images.unsplash.com/..."
            className="input-field"
          />
          {errors.image ? <p className="mt-1 text-xs text-rose-600">{errors.image}</p> : null}
          <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <img
              src={form.image || FALLBACK_EVENT_IMAGE}
              alt="Event banner preview"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_EVENT_IMAGE;
              }}
              className="h-32 w-full object-cover"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isEditing ? 'Save Changes' : 'Publish Event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
