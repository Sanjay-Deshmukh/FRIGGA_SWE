import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';

export default function NotFoundPage() {
  return (
    <MainLayout>
      <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">404 Error</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
        <div className="mt-7 flex items-center gap-3">
          <Link to="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" />
            Back Home
          </Link>
          <Link to="/events" className="btn-secondary">
            <Compass className="h-4 w-4" />
            Explore Events
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
