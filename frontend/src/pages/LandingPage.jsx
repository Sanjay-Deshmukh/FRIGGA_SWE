import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import EventCard from '../components/EventCard';
import { SkeletonEventCard } from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';
import useAuth from '../hooks/useAuth';

export default function LandingPage() {
  const { isAuthenticated, isOrganizer } = useAuth();
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadHomeData = async () => {
      try {
        const [eventsRes, statsRes] = await Promise.all([
          api.get('/events', { params: { limit: 6, sort: 'date_asc', timeframe: 'upcoming' } }),
          api.get('/events/stats'),
        ]);
        if (!cancelled) {
          setFeaturedEvents(eventsRes.data?.data?.events || []);
          setStats(statsRes.data?.data || null);
        }
      } catch (_err) {
        if (!cancelled) {
          setError('Could not load live events right now. Make sure the API server is running.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadHomeData();
    return () => {
      cancelled = true;
    };
  }, []);

  const statItems = [
    { label: 'Upcoming Events', value: stats ? stats.upcomingEvents : '—', icon: Calendar },
    { label: 'Confirmed RSVPs', value: stats ? stats.totalRsvps : '—', icon: Ticket },
    { label: 'Active Organizers', value: stats ? stats.totalOrganizers : '—', icon: Users },
    { label: 'Cities Covered', value: stats ? stats.totalCities : '—', icon: MapPin },
  ];

  const steps = [
    {
      step: '01',
      icon: Compass,
      title: 'Discover curated events',
      description:
        'Browse upcoming tech summits, live music, workshops, sports runs, and networking meetups filtered by category and date.',
    },
    {
      step: '02',
      icon: Ticket,
      title: 'Reserve your seat in one click',
      description:
        'Atomic seat tracking prevents overbooking and duplicate registrations, updating available capacity in real time.',
    },
    {
      step: '03',
      icon: CheckCircle2,
      title: 'Manage RSVPs effortlessly',
      description:
        'Track upcoming activities, review your history, or cancel anytime from your personal dashboard—releasing your seat immediately.',
    },
  ];

  return (
    <MainLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.09),transparent_68%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Event management & RSVP platform
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Discover Events. Make Connections.{' '}
              <span className="text-indigo-600">Create Memories.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Eventify brings event discovery, instant RSVPs, live seat availability, and organizer
              tools together in one calm, reliable workspace—replacing spreadsheets and manual
              guest lists for good.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/events" className="btn-primary w-full px-6 py-3 text-base sm:w-auto">
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthenticated ? (isOrganizer ? '/organizer' : '/dashboard') : '/register'}
                className="btn-secondary w-full px-6 py-3 text-base sm:w-auto"
              >
                {isAuthenticated
                  ? isOrganizer
                    ? 'Open Organizer Hub'
                    : 'Go to My Dashboard'
                  : 'Host an Event'}
              </Link>
            </div>
          </div>

          {/* Platform Statistics */}
          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {statItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 text-center backdrop-blur"
                >
                  <Icon className="mx-auto mb-2 h-5 w-5 text-indigo-600" />
                  <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">{item.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Featured upcoming events
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Hand-picked conferences, concerts, workshops, and community meetups happening soon.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonEventCard key={idx} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={Calendar}
            title="Unable to reach the events service"
            description={error}
            action={
              <Link to="/events" className="btn-secondary">
                Try Explore Page
              </Link>
            }
          />
        ) : featuredEvents.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming events published yet"
            description="Check back shortly or sign up as an organizer to publish the first Eventify experience."
            action={
              <Link to="/register" className="btn-primary">
                Create Organizer Account
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How Eventify works
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Built for speed, clarity, and accurate seat counts from registration to check-in.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition hover:border-indigo-200 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold tracking-widest text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Organizer CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 rounded-3xl border border-indigo-200/80 bg-slate-900 px-8 py-12 text-white shadow-sm lg:flex-row lg:items-center lg:px-14">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Role-based organizer console
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Planning a summit, meetup, or workshop?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              Publish events in minutes, prevent overbooking with atomic seat reservations, and
              monitor your confirmed attendee roster in real time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={isOrganizer ? '/organizer?create=1' : '/register'}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              {isOrganizer ? 'Create an Event' : 'Start Hosting Free'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Browse Events
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
