import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { PageLoader } from './Spinner';

export default function ProtectedRoute({ children, allowedRoles = null }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          This area is reserved for {allowedRoles.join(' and ')} accounts. Your current role is{' '}
          <span className="font-semibold capitalize text-slate-800">{user?.role}</span>.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link to="/dashboard" className="btn-primary">
            Go to Dashboard
          </Link>
          <Link to="/events" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Explore Events
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
