import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, FilterX, Loader2, Search } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import EventCard from '../components/EventCard';
import { SkeletonEventCard } from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import api, { extractErrorMessage } from '../services/api';
import { EVENT_CATEGORIES } from '../utils/format';

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [timeframe, setTimeframe] = useState(searchParams.get('timeframe') || 'upcoming');
  const [sort, setSort] = useState(searchParams.get('sort') || 'date_asc');

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, hasMore: false });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Debounce search typing
  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Sync URL query params for shareable filters
  useEffect(() => {
    const params = {};
    if (searchTerm) params.search = searchTerm;
    if (category && category !== 'All') params.category = category;
    if (date) params.date = date;
    if (timeframe !== 'upcoming') params.timeframe = timeframe;
    if (sort !== 'date_asc') params.sort = sort;
    setSearchParams(params, { replace: true });
  }, [searchTerm, category, date, timeframe, sort, setSearchParams]);

  const fetchEvents = useCallback(
    async (page = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const res = await api.get('/events', {
          params: {
            search: searchTerm || undefined,
            category: category !== 'All' ? category : undefined,
            date: date || undefined,
            timeframe: date ? undefined : timeframe,
            sort,
            page,
            limit: 6,
          },
        });
        const fetched = res.data?.data?.events || [];
        const pageMeta = res.data?.data?.pagination || {
          page: 1,
          pages: 1,
          total: fetched.length,
          hasMore: false,
        };
        setEvents((prev) => (append ? [...prev, ...fetched] : fetched));
        setPagination(pageMeta);
      } catch (err) {
        setError(extractErrorMessage(err, 'Unable to load events. Please try again.'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [searchTerm, category, date, timeframe, sort]
  );

  useEffect(() => {
    fetchEvents(1, false);
  }, [fetchEvents]);

  const hasFilters =
    Boolean(searchInput) || category !== 'All' || Boolean(date) || timeframe !== 'upcoming';

  const resetFilters = () => {
    setSearchInput('');
    setSearchTerm('');
    setCategory('All');
    setDate('');
    setTimeframe('upcoming');
    setSort('date_asc');
  };

  return (
    <MainLayout>
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Explore Events</h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Search upcoming conferences, workshops, concerts, and community gatherings.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="mt-6 grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by event name, venue, or city..."
                className="input-field pl-10"
                aria-label="Search events"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
                aria-label="Filter by category"
              >
                <option value="All">All categories</option>
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
                aria-label="Filter by date"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="input-field"
                aria-label="Sort events"
              >
                <option value="date_asc">Upcoming date (Soonest)</option>
                <option value="date_desc">Date (Latest first)</option>
                <option value="popular">Most registered</option>
                <option value="newest">Recently published</option>
              </select>
            </div>
          </div>

          {/* Category pills + timeframe toggle */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', 'Technology', 'Music', 'Sports', 'Business', 'Education', 'Entertainment'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      category === cat
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              {!date ? (
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
                  {[
                    { value: 'upcoming', label: 'Upcoming' },
                    { value: 'all', label: 'All' },
                    { value: 'past', label: 'Past' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTimeframe(opt.value)}
                      className={`rounded-md px-2.5 py-1 transition ${
                        timeframe === opt.value
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                >
                  <FilterX className="h-3.5 w-3.5" />
                  Reset
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-slate-600">
            {loading ? (
              'Loading events...'
            ) : (
              <>
                Showing <span className="font-semibold text-slate-900">{events.length}</span> of{' '}
                <span className="font-semibold text-slate-900">{pagination.total}</span> events
              </>
            )}
          </p>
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
            title="Could not load events"
            description={error}
            action={
              <button type="button" onClick={() => fetchEvents(1, false)} className="btn-primary">
                Retry
              </button>
            }
          />
        ) : events.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No events match your filters"
            description="Try clearing your search term, picking another category, or switching to All events."
            action={
              hasFilters ? (
                <button type="button" onClick={resetFilters} className="btn-primary">
                  Clear Filters
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>

            {pagination.hasMore ? (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => fetchEvents(pagination.page + 1, true)}
                  disabled={loadingMore}
                  className="btn-secondary px-6 py-2.5"
                >
                  {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {loadingMore ? 'Loading more...' : 'Load More Events'}
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </MainLayout>
  );
}
