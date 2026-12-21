import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck2,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  Pencil,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import EventFormModal from '../components/EventFormModal';
import AttendeesModal from '../components/AttendeesModal';
import Modal from '../components/Modal';
import { PageLoader } from '../components/Spinner';
import api, { extractErrorMessage } from '../services/api';
import useAuth from '../hooks/useAuth';
import {
  CATEGORY_STYLES,
  FALLBACK_EVENT_IMAGE,
  formatEventDate,
  formatTime12h,
} from '../utils/format';

export default function OrganizerDashboardPage() {
  const { user, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('events');

  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    upcomingEvents: 0,
    totalAvailableSeats: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [attendeesEvent, setAttendeesEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchManagedEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/events/mine');
      setEvents(res.data?.data?.events || []);
      setStats(
        res.data?.data?.stats || {
          totalEvents: 0,
          totalRegistrations: 0,
          upcomingEvents: 0,
          totalAvailableSeats: 0,
        }
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your events.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchManagedEvents();
  }, [fetchManagedEvents]);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setEditingEvent(null);
      setFormOpen(true);
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEditModal = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        const res = await api.put(`/events/${editingEvent._id}`, payload);
        toast.success(res.data?.message || 'Event updated successfully.');
      } else {
        const res = await api.post('/events', payload);
        toast.success(res.data?.message || 'Event created and published!');
      }
      setFormOpen(false);
      setEditingEvent(null);
      await fetchManagedEvents();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save the event.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/events/${deleteTarget._id}`);
      toast.success(res.data?.message || 'Event deleted.');
      setDeleteTarget(null);
      await fetchManagedEvents();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete this event.'));
    } finally {
      setDeleting(false);
    }
  };

  const filteredEvents = events.filter((ev) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      ev.title?.toLowerCase().includes(q) ||
      ev.city?.toLowerCase().includes(q) ||
      ev.category?.toLowerCase().includes(q)
    );
  });

  const navItems = [
    { key: 'events', label: 'Manage Events', icon: LayoutDashboard, badge: events.length },
    { key: 'upcoming', label: 'Upcoming Only', icon: CalendarCheck2, badge: stats.upcomingEvents },
  ];

  const displayedEvents =
    activeTab === 'upcoming' ? filteredEvents.filter((e) => !e.isPast) : filteredEvents;

  return (
    <DashboardLayout
      title={isAdmin ? 'Admin Console' : 'Organizer Hub'}
      subtitle={
        isAdmin
          ? 'Monitor and manage all events and registrations across Eventify.'
          : `Create events, monitor seat availability, and view attendees for ${user?.name}.`
      }
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      headerAction={
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      }
    >
      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Calendar}
          label="Total Events"
          value={stats.totalEvents}
          hint={isAdmin ? 'Platform-wide' : 'Published by you'}
          tone="indigo"
        />
        <StatCard
          icon={Users}
          label="Total Registrations"
          value={stats.totalRegistrations}
          hint="Confirmed attendees"
          tone="emerald"
        />
        <StatCard
          icon={CalendarCheck2}
          label="Upcoming Events"
          value={stats.upcomingEvents}
          hint="Accepting RSVPs"
          tone="violet"
        />
        <StatCard
          icon={Ticket}
          label="Available Seats"
          value={stats.totalAvailableSeats}
          hint="Across upcoming events"
          tone="sky"
        />
      </div>

      {loading ? (
        <PageLoader label="Loading managed events..." />
      ) : error ? (
        <EmptyState
          icon={Calendar}
          title="Could not load events"
          description={error}
          action={
            <button type="button" onClick={fetchManagedEvents} className="btn-primary">
              Retry
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Search toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your events..."
                className="input-field pl-9"
              />
            </div>
            <p className="text-xs font-medium text-slate-500">
              {displayedEvents.length} {displayedEvents.length === 1 ? 'event' : 'events'}
            </p>
          </div>

          {displayedEvents.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title={search ? 'No matching events found' : 'No events created yet'}
              description={
                search
                  ? 'Try clearing your search query.'
                  : 'Create your first event to start collecting RSVPs and managing attendees.'
              }
              action={
                !search ? (
                  <button type="button" onClick={openCreateModal} className="btn-primary">
                    <Plus className="h-4 w-4" />
                    Create Your First Event
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="card-surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Event</th>
                      <th className="px-4 py-3.5">Date & Time</th>
                      <th className="px-4 py-3.5">Capacity</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {displayedEvents.map((ev) => {
                      const available =
                        ev.availableSeats !== undefined
                          ? ev.availableSeats
                          : Math.max(0, ev.capacity - ev.registeredCount);
                      const fillPct = ev.capacity
                        ? Math.min(100, Math.round(((ev.registeredCount || 0) / ev.capacity) * 100))
                        : 0;

                      return (
                        <tr key={ev._id} className="transition hover:bg-slate-50/70">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3.5">
                              <img
                                src={ev.image || FALLBACK_EVENT_IMAGE}
                                alt={ev.title}
                                onError={(e) => {
                                  e.currentTarget.src = FALLBACK_EVENT_IMAGE;
                                }}
                                className="h-12 w-16 shrink-0 rounded-lg object-cover"
                              />
                              <div className="min-w-0">
                                <Link
                                  to={`/events/${ev._id}`}
                                  className="line-clamp-1 font-semibold text-slate-900 hover:text-indigo-600"
                                >
                                  {ev.title}
                                </Link>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  <span
                                    className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                      CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Other
                                    }`}
                                  >
                                    {ev.category}
                                  </span>
                                  <span className="text-xs text-slate-500">{ev.city}</span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                            <p className="font-medium text-slate-900">{formatEventDate(ev.date)}</p>
                            <p className="mt-0.5 text-slate-500">
                              {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <div className="w-32">
                              <div className="flex justify-between text-xs font-medium text-slate-700 tabular-nums">
                                <span>
                                  {ev.registeredCount || 0}/{ev.capacity}
                                </span>
                                <span className="text-slate-400">{available} left</span>
                              </div>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${
                                    ev.isFull
                                      ? 'bg-rose-500'
                                      : fillPct >= 75
                                      ? 'bg-amber-500'
                                      : 'bg-indigo-600'
                                  }`}
                                  style={{ width: `${fillPct}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            {ev.isPast ? (
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                Ended
                              </span>
                            ) : ev.isFull ? (
                              <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                Full
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                Open
                              </span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setAttendeesEvent(ev)}
                                title="View attendees"
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
                              >
                                <Users className="h-3.5 w-3.5" />
                                Attendees
                              </button>
                              <Link
                                to={`/events/${ev._id}`}
                                title="Open event page"
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditModal(ev)}
                                title="Edit event"
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(ev)}
                                title="Delete event"
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <EventFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
        initialEvent={editingEvent}
        saving={saving}
      />

      {/* Attendees Modal */}
      <AttendeesModal
        event={attendeesEvent}
        isOpen={Boolean(attendeesEvent)}
        onClose={() => setAttendeesEvent(null)}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Event"
        description="This action cannot be undone. All associated RSVPs will also be removed."
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete{' '}
          <span className="font-semibold text-slate-900">{deleteTarget?.title}</span>?
          {deleteTarget?.registeredCount > 0 ? (
            <span className="mt-2 block text-xs font-medium text-rose-600">
              Note: {deleteTarget.registeredCount} confirmed{' '}
              {deleteTarget.registeredCount === 1 ? 'RSVP' : 'RSVPs'} will be removed.
            </span>
          ) : null}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="btn-secondary"
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="btn-danger"
            disabled={deleting}
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Delete Event
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
