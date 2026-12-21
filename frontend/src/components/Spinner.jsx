import { Loader2 } from 'lucide-react';

export default function Spinner({ size = 'md', label = '' }) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-9 w-9',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2.5">
      <Loader2 className={`${sizes[size] || sizes.md} animate-spin text-indigo-600`} />
      {label ? <p className="text-sm text-slate-500">{label}</p> : null}
    </div>
  );
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[55vh] items-center justify-center px-4">
      <Spinner size="lg" label={label} />
    </div>
  );
}

export function SkeletonEventCard() {
  return (
    <div className="card-surface overflow-hidden">
      <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" />
          <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="flex items-center gap-4 pt-2">
          <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-9 w-full animate-pulse rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}
