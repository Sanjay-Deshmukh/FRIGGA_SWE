import { useEffect, useState } from 'react';
import { Mail, Search, Users } from 'lucide-react';
import Modal from './Modal';
import Spinner from './Spinner';
import EmptyState from './EmptyState';
import api, { extractErrorMessage } from '../services/api';
import { getInitials } from '../utils/format';

export default function AttendeesModal({ event, isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen || !event?._id) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setQuery('');

    api
      .get(`/events/${event._id}/attendees`)
      .then((res) => {
        if (!cancelled) {
          setData(res.data.data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractErrorMessage(err, 'Unable to load attendees.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, event]);

  const filteredAttendees = (data?.attendees || []).filter((item) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      item.user?.name?.toLowerCase().includes(q) || item.user?.email?.toLowerCase().includes(q)
    );
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Attendees — ${event?.title || 'Event'}`}
      description="Live registration roster synced with MongoDB."
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="py-10">
          <Spinner size="md" label="Loading attendee list..." />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {data?.summary?.confirmedCount ?? 0}
              </p>
              <p className="text-xs text-slate-500">Confirmed</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xl font-bold text-indigo-600 tabular-nums">
                {data?.summary?.availableSeats ?? 0}
              </p>
              <p className="text-xs text-slate-500">Seats Left</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xl font-bold text-slate-600 tabular-nums">
                {data?.summary?.cancelledCount ?? 0}
              </p>
              <p className="text-xs text-slate-500">Cancelled</p>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter attendees by name or email..."
              className="input-field pl-9"
            />
          </div>

          {filteredAttendees.length === 0 ? (
            <EmptyState
              icon={Users}
              title={query ? 'No matching attendees' : 'No registrations yet'}
              description={
                query
                  ? 'Try adjusting your search query.'
                  : 'Once users RSVP to this event, they will appear here automatically.'
              }
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {filteredAttendees.map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
                      {getInitials(item.user?.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.user?.name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                        <Mail className="h-3 w-3" />
                        {item.user?.email}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      Confirmed
                    </span>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {new Date(item.registeredAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
