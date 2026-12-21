export const EVENT_CATEGORIES = [
  'Technology',
  'Music',
  'Sports',
  'Business',
  'Education',
  'Entertainment',
  'Arts',
  'Health',
  'Networking',
  'Other',
];

export const CATEGORY_STYLES = {
  Technology: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  Music: 'bg-violet-50 text-violet-700 border-violet-200/80',
  Sports: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  Business: 'bg-sky-50 text-sky-700 border-sky-200/80',
  Education: 'bg-amber-50 text-amber-700 border-amber-200/80',
  Entertainment: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/80',
  Arts: 'bg-rose-50 text-rose-700 border-rose-200/80',
  Health: 'bg-teal-50 text-teal-700 border-teal-200/80',
  Networking: 'bg-blue-50 text-blue-700 border-blue-200/80',
  Other: 'bg-slate-100 text-slate-700 border-slate-200/80',
};

export const FALLBACK_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';

export function formatEventDate(dateInput, options = {}) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  });
}

export function formatEventDateShort(dateInput) {
  if (!dateInput) return { month: '', day: '' };
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return { month: '', day: '' };
  return {
    month: date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase(),
    day: date.toLocaleDateString('en-US', { day: '2-digit', timeZone: 'UTC' }),
  };
}

export function formatTime12h(time24) {
  if (!time24 || !/^\d{2}:\d{2}$/.test(time24)) return time24 || '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${suffix}`;
}

export function toDateInputValue(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export function truncateText(text = '', maxLength = 110) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}…`;
}
