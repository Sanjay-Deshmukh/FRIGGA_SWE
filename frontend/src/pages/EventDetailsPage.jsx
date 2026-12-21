import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Ticket,
  Users,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import { PageLoader } from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import api, { extractErrorMessage } from '../services/api';
import useAuth from '../hooks/useAuth';
import {
  CATEGORY_STYLES,
  FALLBACK_EVENT_IMAGE,
  formatEventDate,
  formatTime12h,
  getInitials,
} from '../utils/format';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/events/${id}`);
      setEvent(res.data?.data?.event || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Event could not be found.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent, isAuthenticated]);

  const handleRsvp = async () => {
    if (!isAuthenticated) {
      toast('Please log in to reserve your seat.', { icon: '🔐' });
      navigate('/login', { state: { from: location } });
      return;
    }

    setActionLoading(true);
    try {
      const res = await api.post(`/rsvps/${id}`);
      const updated = res.data?.data?.event;
      if (updated) {
        setEvent(updated);
      } else {
        await loadEvent();
      }
      toast.success(res.data?.message || 'RSVP confirmed! Your seat is reserved.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not complete your RSVP.'));
      await loadEvent();
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRsvp = async () => {
    setActionLoading(true);
    try {
      const res = await api.delete(`/rsvps/${id}`);
      const updated = res.data?.data?.event;
      if (updated) {
        setEvent(updated);
      } else {
        await loadEvent();
      }
      toast.success(res.data?.message || 'RSVP cancelled. Your seat has been released.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not cancel your RSVP.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <PageLoader label="Loading event details..." />
      </MainLayout>
    );
  }

  if (error || !event) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <EmptyState
            icon={AlertCircle}
            title="Event unavailable"
            description={error || 'This event may have been removed.'}
            action={
              <Link to="/events" className="btn-primary">
                <ArrowLeft className="h-4 w-4" />
                Back to Explore Events
              </Link>
            }
          />
        </div>
      </MainLayout>
    );
  }

  const availableSeats =
    event.availableSeats !== undefined
      ? event.availableSeats
      : Math.max(0, (event.capacity || 0) - (event.registeredCount || 0));
  const fillPercent = event.capacity
    ? Math.min(100, Math.round(((event.registeredCount || 0) / event.capacity) * 100))
    : 0;
  const isRegistered = event.userRsvpStatus === 'confirmed';
  const isFull = event.isFull || availableSeats === 0;
  const isOrganizerOwner =
    user && event.organizer && user._id === (event.organizer._id || event.organizer);

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Explore Events
          </Link>
          {isOrganizerOwner ? (
            <Link to="/organizer" className="btn-secondary py-1.5 text-xs">
              Manage in Organizer Hub
            </Link>
          ) : null}
        </div>

        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 shadow-sm">
          <div className="aspect-[16/7] min-h-[240px] w-full">
            <img
              src={event.image || FALLBACK_EVENT_IMAGE}
              alt={event.title}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_EVENT_IMAGE;
              }}
              className="h-full w-full object-cover opacity-90"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border bg-white/95 px-3 py-1 text-xs font-semibold ${
                  CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Other
                }`}
              >
                {event.category}
              </span>
              {isRegistered ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  You&apos;re Registered
                </span>
              ) : null}
              {event.isPast ? (
                <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-semibold text-white">
                  Event Ended
                </span>
              ) : isFull ? (
                <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
                  Sold Out
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 max-w-4xl text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {event.title}
            </h1>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* Left: Details & Description */}
          <div className="space-y-6 lg:col-span-2">
            <div className="card-surface grid gap-5 p-6 sm:grid-cols-2">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Date
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {formatEventDate(event.date)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Time
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 sm:col-span-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Venue & Location
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {event.location}
                  </p>
                  <p className="text-sm text-slate-500">{event.city}</p>
                </div>
              </div>
            </div>

            <div className="card-surface p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-slate-900">About this event</h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
                {event.description}
              </p>
            </div>

            {/* Organizer Card */}
            <div className="card-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Hosted by
              </h2>
              <div className="mt-4 flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                  {getInitials(event.organizer?.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {event.organizer?.name || 'Eventify Organizer'}
                  </p>
                  {event.organizer?.email ? (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
                      <Mail className="h-3.5 w-3.5" />
                      {event.organizer.email}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Right: RSVP Sticky Card */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card-surface p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-500">Registration</span>
                <span className="text-lg font-bold text-slate-900">Free RSVP</span>
              </div>

              <div className="mt-5 space-y-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Users className="h-4 w-4 text-indigo-500" />
                    Registered
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {event.registeredCount || 0} / {event.capacity}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Ticket className="h-4 w-4 text-emerald-500" />
                    Available seats
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      availableSeats === 0
                        ? 'text-rose-600'
                        : availableSeats <= 10
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {availableSeats}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isFull ? 'bg-rose-500' : fillPercent >= 75 ? 'bg-amber-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500">{fillPercent}% of total capacity reserved</p>
              </div>

              <div className="mt-5">
                {event.isPast ? (
                  <button
                    type="button"
                    disabled
                    className="btn-secondary w-full cursor-not-allowed py-3 opacity-70"
                  >
                    Event Has Ended
                  </button>
                ) : isRegistered ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      Your seat is confirmed!
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelRsvp}
                      disabled={actionLoading}
                      className="btn-danger w-full py-3"
                    >
                      {actionLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      Cancel RSVP
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleRsvp}
                    disabled={actionLoading || (isFull && isAuthenticated)}
                    className="btn-primary w-full py-3 text-base"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Ticket className="h-4 w-4" />
                    )}
                    {isFull ? 'Event Full' : isAuthenticated ? 'RSVP Now' : 'Log in to RSVP'}
                  </button>
                )}

                {isFull && !isRegistered && !event.isPast ? (
                  <p className="mt-2.5 text-center text-xs text-rose-600">
                    Maximum capacity reached. Check back if another attendee cancels.
                  </p>
                ) : null}

                {isRegistered ? (
                  <Link
                    to="/dashboard"
                    className="mt-3 block text-center text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View in My Dashboard →
                  </Link>
                ) : null}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </MainLayout>
  );
}
