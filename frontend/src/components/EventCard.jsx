import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  CATEGORY_STYLES,
  FALLBACK_EVENT_IMAGE,
  formatEventDateShort,
  formatTime12h,
  truncateText,
} from '../utils/format';

export default function EventCard({ event }) {
  const { month, day } = formatEventDateShort(event.date);
  const availableSeats =
    event.availableSeats !== undefined
      ? event.availableSeats
      : Math.max(0, (event.capacity || 0) - (event.registeredCount || 0));
  const fillPercent = event.capacity
    ? Math.min(100, Math.round(((event.registeredCount || 0) / event.capacity) * 100))
    : 0;
  const isFull = event.isFull || availableSeats === 0;
  const isRegistered = event.userRsvpStatus === 'confirmed';

  return (
    <article className="group card-surface flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-soft">
      <Link to={`/events/${event._id}`} className="relative block aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={event.image || FALLBACK_EVENT_IMAGE}
          alt={event.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_EVENT_IMAGE;
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3.5 top-3.5 flex flex-col items-center rounded-xl bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur">
          <span className="text-[10px] font-bold tracking-wider text-indigo-600">{month}</span>
          <span className="text-base font-bold leading-tight text-slate-900 tabular-nums">{day}</span>
        </div>

        <div className="absolute right-3.5 top-3.5 flex flex-col items-end gap-1.5">
          {isRegistered ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Registered
            </span>
          ) : event.isPast ? (
            <span className="rounded-full bg-slate-800/90 px-2.5 py-1 text-xs font-semibold text-white">
              Past Event
            </span>
          ) : isFull ? (
            <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Sold Out
            </span>
          ) : availableSeats <= 10 ? (
            <span className="rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Almost Full
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Other
            }`}
          >
            {event.category}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            {formatTime12h(event.startTime)}
          </span>
        </div>

        <Link to={`/events/${event._id}`}>
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900 transition group-hover:text-indigo-600">
            {event.title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {truncateText(event.description, 105)}
        </p>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {event.location}, {event.city}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <Users className="h-3.5 w-3.5 text-indigo-500" />
              {availableSeats} {availableSeats === 1 ? 'seat' : 'seats'} left
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              {event.registeredCount || 0}/{event.capacity}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                isFull ? 'bg-rose-500' : fillPercent >= 75 ? 'bg-amber-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <Link
          to={`/events/${event._id}`}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:border-indigo-600 hover:bg-indigo-600 hover:text-white"
        >
          View Details
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
