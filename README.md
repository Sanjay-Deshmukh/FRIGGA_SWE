# Eventify — Full-Stack MERN Event Management & RSVP Platform

Eventify is a full-stack Event Management and RSVP web application built with **MongoDB, Express.js, React.js, and Node.js**. It provides event discovery, atomic seat-safe RSVPs, personalized attendee dashboards, and a role-based organizer/admin console.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Environment Setup](#environment-setup)
- [Installation & Running Locally](#installation--running-locally)
- [Sample Credentials](#sample-credentials)
- [Testing](#testing)
- [Known Limitations](#known-limitations)
- [Code0 Usage Experience](#code0-usage-experience)
- [Screenshots](#screenshots)

---

## Project Overview

Eventify replaces fragmented spreadsheets and manual guest lists with a single, clean platform where:

- **Attendees** can explore upcoming events, filter by category/date/search keyword, view live seat availability, reserve seats in one click, and manage or cancel their RSVPs from a personal dashboard.
- **Organizers** can publish, update, and delete their own events, monitor registration capacity in real time, and inspect their confirmed attendee roster.
- **Admins** can oversee and manage all events and registrations across the entire platform.

## Problem Statement

Managing event registrations manually often leads to duplicate sign-ups, overbooked venues, outdated seat counts, and poor communication between organizers and attendees. Eventify solves this by enforcing **atomic seat reservation updates**, **unique RSVP indexes**, **JWT authentication**, and **role-based authorization** directly at the database and API layer.

---

## Key Features

### Attendee Experience
- Modern landing page with live platform statistics and featured upcoming events fetched from MongoDB.
- Full-text search (title, description, venue, city), category filtering, date picker, timeframe switcher (Upcoming / All / Past), sorting, and load-more pagination.
- Detailed event view with banner imagery, organizer info, live capacity progress bar, and instant RSVP / Cancel RSVP actions.
- Personal dashboard tracking **Total Registered**, **Upcoming Events**, **Completed Events**, and **Cancelled RSVPs**, plus event history and profile/password management.

### Organizer & Admin Experience
- Dedicated **Organizer Hub / Admin Console** protected by role-based access control.
- KPI overview for **Total Events**, **Total Registrations**, **Upcoming Events**, and **Total Available Seats**.
- Create, edit, and delete events via validated modal forms with image preview.
- Live **Attendees Roster** modal with search filtering and confirmed/cancelled summaries.
- Strict ownership enforcement: organizers can only edit/delete/view attendees of events they own; admins can manage all events.

### Reliability & Security
- Password hashing with `bcryptjs` (salt rounds: 12) and `select: false` protection on password hashes.
- Stateless JWT authentication with automatic session verification on browser refresh (`GET /api/auth/me`).
- Self-registration restricted strictly to `user` or `organizer` roles (never `admin`).
- Atomic MongoDB `findOneAndUpdate` seat reservation and rollback prevents overbooking under concurrent RSVP requests.
- Consistent `express-validator` input validation and centralized Express error handling for invalid ObjectIds, missing records, duplicates, and auth errors.

---

## Technology Stack

**Frontend**
- React.js 18 with Vite
- Tailwind CSS
- React Router DOM v6
- Axios (with JWT request & 401 response interceptors)
- Lucide React icons
- React Hot Toast notifications

**Backend**
- Node.js & Express.js
- MongoDB & Mongoose ODM
- JSON Web Tokens (`jsonwebtoken`)
- `bcryptjs`
- `express-validator`
- `dotenv` & `cors`

**Testing**
- Jest
- Supertest
- `mongodb-memory-server`

---

## Project Architecture

```text
Eventify/
├── frontend/
│   ├── src/
│   │   ├── components/       # EventCard, Navbar, Footer, Modal, StatCard, Spinner,
│   │   │                     # EmptyState, ProtectedRoute, EventFormModal, AttendeesModal
│   │   ├── context/          # AuthContext (JWT persistence & session verification)
│   │   ├── hooks/            # useAuth
│   │   ├── layouts/          # MainLayout, DashboardLayout
│   │   ├── pages/            # Landing, Login, Register, ExploreEvents, EventDetails,
│   │   │                     # UserDashboard, OrganizerDashboard, NotFound
│   │   ├── services/         # Axios instance & error helpers
│   │   ├── utils/            # Date/time formatting, categories, initials
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── backend/
│   ├── config/db.js          # MongoDB connection setup
│   ├── controllers/          # auth, event, rsvp, user controllers
│   ├── middleware/           # authMiddleware, roleMiddleware, errorMiddleware
│   ├── models/               # User, Event, RSVP Mongoose schemas
│   ├── routes/               # auth, event, rsvp, user Express routers
│   ├── utils/                # generateToken
│   ├── validators/           # authValidator, eventValidator
│   ├── tests/api.test.js     # Jest + Supertest integration tests
│   ├── seed.js               # Sample data seeder (10 events, 5 users, RSVPs)
│   ├── server.js             # Express app entry point
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Database Schema

### User
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–80 chars |
| `email` | String | Required, unique, lowercase |
| `password` | String | Required, min 8 chars, hashed, `select: false` |
| `role` | String | `'user'`, `'organizer'`, or `'admin'` (default `'user'`) |
| `createdAt` | Date | Auto-managed timestamp |

### Event
| Field | Type | Notes |
| --- | --- | --- |
| `title` | String | Required, 3–120 chars |
| `description` | String | Required, 20–4000 chars |
| `category` | String | Enum: Technology, Music, Sports, Business, Education, Entertainment, Arts, Health, Networking, Other |
| `image` | String | Optional HTTP/HTTPS banner URL |
| `date` | Date | Required event date |
| `startTime` / `endTime` | String | Required `HH:mm` format (`endTime > startTime`) |
| `location` / `city` | String | Required venue and city |
| `capacity` | Number | Required integer ≥ 1 |
| `registeredCount` | Number | Atomically maintained count of confirmed RSVPs |
| `organizer` | ObjectId | Reference to `User` |
| `createdAt` | Date | Auto-managed timestamp |

*Indexes:* `{ date: 1, category: 1 }`, `{ organizer: 1 }`, text index on `title`, `description`, `city`, `location`.

### RSVP
| Field | Type | Notes |
| --- | --- | --- |
| `user` | ObjectId | Reference to `User` |
| `event` | ObjectId | Reference to `Event` |
| `status` | String | `'confirmed'` or `'cancelled'` |
| `createdAt` | Date | Auto-managed timestamp |

*Constraints:* Unique compound index `{ user: 1, event: 1 }`. Cancelled RSVPs are reactivated atomically if the user re-registers, preserving cancellation history and preventing duplicate active RSVPs.

---

## API Documentation

All responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register as `user` or `organizer` |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT |
| `GET` | `/api/auth/me` | Private | Verify token and return current user |

### Events
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | List events (`search`, `category`, `date`, `timeframe`, `sort`, `page`, `limit`) |
| `GET` | `/api/events/stats` | Public | Platform-wide event & RSVP counts |
| `GET` | `/api/events/mine` | Organizer / Admin | Managed events + KPI stats |
| `GET` | `/api/events/:id` | Public (optional auth) | Single event details + caller's `userRsvpStatus` |
| `POST` | `/api/events` | Organizer / Admin | Create a new event |
| `PUT` | `/api/events/:id` | Owner / Admin | Update event (prevents lowering capacity below registrations) |
| `DELETE` | `/api/events/:id` | Owner / Admin | Delete event and remove associated RSVPs |
| `GET` | `/api/events/:eventId/attendees` | Owner / Admin | View confirmed attendee list & summary counts |

### RSVPs
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/rsvps/:eventId` | Private | Atomically reserve a seat (rejects duplicates, past, and full events) |
| `DELETE` | `/api/rsvps/:eventId` | Private | Cancel active RSVP and release seat atomically |
| `GET` | `/api/rsvps/my-events` | Private | List caller's RSVPs and dashboard stats |

### Users
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/profile` | Private | Get user profile & activity counts |
| `PUT` | `/api/users/profile` | Private | Update name and optionally change password |

---

## Environment Setup

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/eventify
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Running Locally

1. **Install dependencies**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Configure environment files**
   Create `backend/.env` and `frontend/.env` from their `.env.example` templates and set a valid `MONGO_URI` (local MongoDB or MongoDB Atlas) and `JWT_SECRET`.

3. **Seed sample data** *(populates 5 accounts, 10 realistic events across categories, and sample RSVPs)*
   ```bash
   cd backend
   npm run seed
   ```

4. **Start the backend API server**
   ```bash
   cd backend
   npm run dev
   ```
   The API runs at `http://localhost:5000/api` (health check: `GET /api/health`).

5. **Start the frontend dev server**
   ```bash
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## Sample Credentials

After running `npm run seed`, the following development accounts are created (overrideable via `SEED_*` environment variables):

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| **Admin** | Eventify Admin | `admin@eventify.app` | `AdminPass123!` |
| **Organizer** | Priya Sharma | `priya@eventify.app` | `Organizer123!` |
| **Organizer** | Marcus Chen | `marcus@eventify.app` | `Organizer123!` |
| **User** | Alex Rivera | `alex@eventify.app` | `Attendee123!` |
| **User** | Maya Patel | `maya@eventify.app` | `Attendee123!` |

> **Note:** Seeded data also includes a **2-seat sold-out event** (*VIP Cloud Architecture Fireside*) and a **past event** (*Autumn Tech & Creators Mixer 2026*) so full-capacity and past-event guards can be tested immediately.

---

## Testing

The backend test suite uses **Jest**, **Supertest**, and **`mongodb-memory-server`** to test authentication, authorization, event CRUD, validation, past-event guards, cancellation seat restoration, and concurrent RSVP race conditions against a real MongoDB instance:

```bash
cd backend
npm test
```

Latest verified test run: **14/14 passed** in `backend/tests/api.test.js`.

To verify the frontend production build:

```bash
cd frontend
npm run build
```

Latest verified build: **Vite production build succeeded** (`1664` modules transformed, zero errors).

### Verified End-to-End Checklist
- MongoDB connection and platform stats (`GET /api/events/stats`)
- User registration (`201`) and login (`200`) with JWT issuance
- Protected route enforcement (`401` unauthenticated, `403` non-organizer on organizer routes)
- Organizer create (`201`), update (`200`), and delete (`200`) with RSVP cleanup
- RSVP creation (`201`), duplicate prevention (`409`), full-capacity rejection (`400`), and cancellation seat release (`200`)
- User dashboard live database stats (`GET /api/rsvps/my-events`)

---

## Known Limitations

- **Single-instance in-memory dev option:** A local MongoDB daemon (`mongod`) is not bundled with the repo; for persistent data storage, configure a local MongoDB service or MongoDB Atlas URI in `backend/.env`.
- **Image hosting:** Event banner images use external URLs (no built-in file upload / S3 / Cloudinary storage yet).
- **Email notifications & password reset:** Confirmation emails, event reminder emails, and forgot-password email flows are not implemented.
- **No automated frontend E2E tests yet:** Automated tests currently cover the backend REST API (Jest + Supertest); frontend verification was performed via production build checks and manual/live API probes.
- **Local concurrency vs. replica-set transactions:** Atomic seat reservation uses `findOneAndUpdate` with conditional `$expr` guards and compensating rollback (so it works on standalone MongoDB without requiring a replica set).

---

## Code0 Usage Experience

Eventify was prepared alongside the **Code0 (CodeZero AI IDE) VS Code extension** (`frigga.code0` v2.3.5, [Marketplace Link](https://marketplace.visualstudio.com/items?itemName=frigga.code0)).

> **Submission Reminder:** Before replying with your GitHub link, replace the placeholders below with your actual observations from running these 4 activities in VS Code with Code0 (keep every claim factual).

### Activity 1 — Extension Manifest & Command Palette Audit *(Completed)*
- **How Code0 was used:** Inspected the installed `frigga.code0-2.3.5` extension configuration (`package.json`, commands, settings, and privacy model) to verify how Code0 integrates with Eventify's workspace.
- **How it helped:** Identified all available CodeZero views (`Files`, `Settings`, `Session Usage`), commands (`Graph`, `Functions`, `Git Tree`, `Tasks`, `Chat`), and Windows CLI path requirements (`code0.providerPaths`).
- **Independently verified:** Checked `package.json` lines 73–170 and confirmed a prefix mismatch (`"Code Zero:"` with a space on 5 repo commands vs `"CodeZero:"` on the remaining 17).
- **Outcome:** Documented the exact setup requirements and filed the reproducible findings in the QA report.

### Activity 2 — Architecture & RSVP Flow Tracing *(Complete in VS Code)*
- **How Code0 was used:** Indexed the Eventify repo in Code0 and used `CodeZero: Graph` / `CodeZero: Functions` to trace `POST /api/rsvps/:eventId` through `rsvpRoutes.js` → `rsvpController.js` → `Event` & `RSVP` models.
- **How it helped:** *<Describe how the visual graph/trace clarified dependencies or saved search time.>*
- **Independently verified:** *<Compare edges shown in Code0 against actual `require()` imports and lines in `backend/controllers/rsvpController.js`.>*
- **Outcome:** *<State final result / any fix made.>*

### Activity 3 — Planned Mode Feature / Improvement Workflow *(Complete in VS Code)*
- **How Code0 was used:** Switched Code0 Chat to **Planned** mode and requested a small Eventify enhancement (e.g., search debounce improvement, CSV attendee export, or extra validation).
- **How it helped:** *<Describe how the plan breakdown and questions helped before writing code.>*
- **Independently verified:** Ran `git status` / `git diff` before approving the plan to confirm zero premature repository edits, then reviewed the diff and ran `npm --prefix backend test` and `npm --prefix frontend run build` after implementation.
- **Outcome:** *<State final result and passing test count.>*

### Activity 4 — Security Review of JWT Auth & Role Middleware *(Complete in VS Code)*
- **How Code0 was used:** Invoked Code0's **Security Reviewer** specialist against `backend/controllers/authController.js`, `backend/middleware/authMiddleware.js`, `backend/middleware/roleMiddleware.js`, and `backend/controllers/rsvpController.js`.
- **How it helped:** *<List findings raised by Code0 (e.g., admin self-registration guard, token expiry, CORS, password projection).>*
- **Independently verified:** Checked each reported finding directly against source lines and verified via Jest/Supertest (`api.test.js`) and clean `git status`.
- **Outcome:** *<State confirmed safeguards or fixes applied.>*

---

## Screenshots

Run the application locally and capture screenshots of the following key views for your portfolio or submission:

- *Landing Page* — Hero section, live platform stats, featured upcoming events
- *Explore Events* — Search, category filters, date filter, and load-more grid
- *Event Details* — Large banner, organizer card, seat availability bar, RSVP / Cancel button
- *User Dashboard* — KPI stats, upcoming RSVPs, event history, and profile settings
- *Organizer Hub* — KPI stats, event management table, create/edit modal, and attendees roster
