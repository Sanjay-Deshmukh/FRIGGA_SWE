import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Compass,
  History,
  LayoutDashboard,
  Loader2,
  MapPin,
  Save,
  Ticket,
  User,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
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

export default function UserDashboardPage() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [rsvps, setRsvps] = useState([]);
  const [stats, setStats] = useState({
    totalRegistered: 0,
    upcomingEvents: 0,
    completedEvents: 0,
    cancelledRsvps: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    setProfileForm((prev) => ({ ...prev, name: user?.name || '' }));
  }, [user]);

  const selectTab = (key) => {
    setActiveTab(key);
    setSearchParams(key === 'overview' ? {} : { tab: key }, { replace: true });
  };

  const fetchMyRsvps = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/rsvps/my-events');
      setRsvps(res.data?.data?.rsvps || []);
      setStats(
        res.data?.data?.stats || {
          totalRegistered: 0,
          upcomingEvents: 0,
          completedEvents: 0,
          cancelledRsvps: 0,
        }
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your RSVPs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyRsvps();
  }, [fetchMyRsvps]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget?.event?._id) return;
    setCancelling(true);
    try {
      await api.delete(`/rsvps/${cancelTarget.event._id}`);
      toast.success('RSVP cancelled and seat released.');
      setCancelTarget(null);
      await fetchMyRsvps();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to cancel RSVP.'));
    } finally {
      setCancelling(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim() || profileForm.name.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }
    if (profileForm.newPassword) {
      if (profileForm.newPassword.length < 8) {
        toast.error('New password must be at least 8 characters.');
        return;
      }
      if (profileForm.newPassword !== profileForm.confirmNewPassword) {
        toast.error('New passwords do not match.');
        return;
      }
      if (!profileForm.currentPassword) {
        toast.error('Please enter your current password to change it.');
        return;
      }
    }

    setProfileSaving(true);
    try {
      const payload = { name: profileForm.name.trim() };
      if (profileForm.newPassword) {
        payload.currentPassword = profileForm.currentPassword;
        payload.newPassword = profileForm.newPassword;
      }
      const res = await api.put('/users/profile', payload);
      if (res.data?.data?.user) {
        updateUser(res.data.data.user);
      }
      toast.success('Profile updated successfully.');
      setProfileForm((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      }));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update your profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const upcomingRsvps = rsvps.filter((r) => r.status === 'confirmed' && !r.isCompleted);
  const historyRsvps = rsvps.filter((r) => r.isCompleted || r.status === 'cancelled');

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'rsvps', label: 'My RSVPs', icon: Ticket, badge: upcomingRsvps.length },
    { key: 'history', label: 'Event History', icon: History, badge: historyRsvps.length },
    { key: 'profile', label: 'Profile', icon: User },
  ];

  const renderRsvpRow = (item, allowCancel = true) => {
    const ev = item.event;
    if (!ev) return null;
    const isCancelled = item.status === 'cancelled';

    return (
      <div
        key={item._id}
        className="card-surface flex flex-col gap-4 p-4 transition hover:border-slate-300 sm:flex-row sm:items-center"
      >
        <Link to={`/events/${ev._id}`} className="block shrink-0 overflow-hidden rounded-xl sm:w-36">
          <img
            src={ev.image || FALLBACK_EVENT_IMAGE}
            alt={ev.title}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_EVENT_IMAGE;
            }}
            className="aspect-[16/10] w-full object-cover"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Other
              }`}
            >
              {ev.category}
            </span>
            {isCancelled ? (
              <span className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                Cancelled
              </span>
            ) : item.isCompleted ? (
              <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                Completed
              </span>
            ) : (
              <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Confirmed
              </span>
            )}
          </div>

          <Link to={`/events/${ev._id}`}>
            <h3 className="mt-1.5 truncate text-base font-semibold text-slate-900 hover:text-indigo-600">
              {ev.title}
            </h3>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formatEventDate(ev.date)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {formatTime12h(ev.startTime)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {ev.city}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
          <Link to={`/events/${ev._id}`} className="btn-secondary px-3 py-1.5 text-xs">
            View Event
          </Link>
          {allowCancel && !isCancelled && !item.isCompleted ? (
            <button
              type="button"
              onClick={() => setCancelTarget(item)}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel RSVP
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'there'}`}
      subtitle="Track your upcoming events, manage RSVPs, and keep your profile updated."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={selectTab}
      headerAction={
        <Link to="/events" className="btn-primary">
          <Compass className="h-4 w-4" />
          Explore Events
        </Link>
      }
    >
      {loading ? (
        <PageLoader label="Loading your dashboard..." />
      ) : error ? (
        <EmptyState
          icon={Calendar}
          title="Could not load dashboard"
          description={error}
          action={
            <button type="button" onClick={fetchMyRsvps} className="btn-primary">
              Retry
            </button>
          }
        />
      ) : (
        <>
          {activeTab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={Ticket}
                  label="Total Registered"
                  value={stats.totalRegistered}
                  hint="Confirmed RSVPs"
                  tone="indigo"
                />
                <StatCard
                  icon={CalendarCheck2}
                  label="Upcoming Events"
                  value={stats.upcomingEvents}
                  hint="Active reservations"
                  tone="emerald"
                />
                <StatCard
                  icon={CheckCircle2}
                  label="Completed Events"
                  value={stats.completedEvents}
                  hint="Events attended"
                  tone="sky"
                />
                <StatCard
                  icon={XCircle}
                  label="Cancelled RSVPs"
                  value={stats.cancelledRsvps}
                  hint="Released seats"
                  tone="rose"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Your upcoming events</h2>
                  {upcomingRsvps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => selectTab('rsvps')}
                      className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Manage all →
                    </button>
                  ) : null}
                </div>

                {upcomingRsvps.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title="No upcoming RSVPs yet"
                    description="Explore upcoming conferences, concerts, workshops, and meetups to reserve your first seat."
                    action={
                      <Link to="/events" className="btn-primary">
                        Browse Upcoming Events
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {upcomingRsvps.slice(0, 4).map((item) => renderRsvpRow(item, true))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === 'rsvps' ? (
            <div className="space-y-4">
              {upcomingRsvps.length === 0 ? (
                <EmptyState
                  icon={Ticket}
                  title="You have no active upcoming RSVPs"
                  description="Once you register for an event, it will appear here so you can manage it anytime."
                  action={
                    <Link to="/events" className="btn-primary">
                      Explore Events
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {upcomingRsvps.map((item) => renderRsvpRow(item, true))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === 'history' ? (
            <div className="space-y-4">
              {historyRsvps.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="No event history yet"
                  description="Completed events you attended and any cancelled RSVPs will be recorded here."
                />
              ) : (
                <div className="space-y-3">
                  {historyRsvps.map((item) => renderRsvpRow(item, false))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === 'profile' ? (
            <div className="card-surface max-w-2xl p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-slate-900">Profile Information</h2>
              <p className="mt-1 text-sm text-slate-500">
                Update your display name or change your account password.
              </p>

              <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-name" className="label-text">
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-email" className="label-text">
                      Email Address
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-text">Account Role</label>
                  <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
                    {user?.role}
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Change Password <span className="font-normal text-slate-400">(optional)</span>
                  </h3>
                  <div className="mt-3 space-y-4">
                    <div>
                      <label htmlFor="current-password" className="label-text">
                        Current Password
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        value={profileForm.currentPassword}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                        }
                        placeholder="Enter current password"
                        className="input-field"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="new-password" className="label-text">
                          New Password
                        </label>
                        <input
                          id="new-password"
                          type="password"
                          value={profileForm.newPassword}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, newPassword: e.target.value }))
                          }
                          placeholder="Min. 8 characters"
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label htmlFor="confirm-new-password" className="label-text">
                          Confirm New Password
                        </label>
                        <input
                          id="confirm-new-password"
                          type="password"
                          value={profileForm.confirmNewPassword}
                          onChange={(e) =>
                            setProfileForm((prev) => ({
                              ...prev,
                              confirmNewPassword: e.target.value,
                            }))
                          }
                          placeholder="Repeat new password"
                          className="input-field"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={profileSaving} className="btn-primary">
                    {profileSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </>
      )}

      {/* Cancel RSVP Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel RSVP"
        description="Your reserved seat will be released immediately so another attendee can register."
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to cancel your registration for{' '}
          <span className="font-semibold text-slate-900">{cancelTarget?.event?.title}</span>?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setCancelTarget(null)}
            className="btn-secondary"
            disabled={cancelling}
          >
            Keep RSVP
          </button>
          <button
            type="button"
            onClick={handleConfirmCancel}
            className="btn-danger"
            disabled={cancelling}
          >
            {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Yes, Cancel RSVP
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
