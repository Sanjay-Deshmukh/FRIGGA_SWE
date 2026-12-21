import { Link } from 'react-router-dom';
import { CalendarCheck2, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <CalendarCheck2 className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                Event<span className="text-indigo-600">ify</span>
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Modern event management and real-time RSVP tracking for communities, organizers, and
              teams.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/events" className="hover:text-indigo-600">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600">
                  My Dashboard
                </Link>
              </li>
              <li>
                <Link to="/organizer" className="hover:text-indigo-600">
                  Organizer Hub
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Categories
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              {['Technology', 'Music', 'Business', 'Education', 'Sports'].map((cat) => (
                <li key={cat}>
                  <Link to={`/events?category=${cat}`} className="hover:text-indigo-600">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Contact
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-indigo-500" />
                <span>hello@eventify.app</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-indigo-500" />
                <span>+91 80 4123 9800</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-500" />
                <span>Indiranagar, Bengaluru</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Eventify. All rights reserved.</p>
          <p>Built with MongoDB, Express, React & Node.js</p>
        </div>
      </div>
    </footer>
  );
}
