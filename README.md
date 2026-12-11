# Event Ticket Booking System

A full-stack Event Ticket Booking System built for the Incubyte Software
Craftsperson Internship assessment (TDD Kata). Users register, browse and
search upcoming events, book tickets, and cancel bookings. Admins manage
events and seat inventory. All business rules — unique event codes, ticket
validation, no booking past events, price snapshots, and cancellation rules —
are enforced in the backend service layer and covered by automated tests.

## Tech stack

- **Backend:** Node.js, Express, SQLite (better-sqlite3), JWT auth, bcryptjs
- **Frontend:** React + Vite, Tailwind CSS
- **Tests:** Jest + Supertest (backend API, in-memory SQLite per test)

## Project structure

```
backend/
  src/
    app.js            Express app factory + central error handler
    server.js         Entry point (PORT env, default 4000)
    db.js             SQLite schema + demo admin seed
    errors.js         ApiError types
    middleware/auth.js  JWT issue/verify, admin guard
    routes/           auth, events, bookings (thin HTTP layer)
    services/         authService, eventService, bookingService (business rules)
  tests/api.test.js   Jest + Supertest suite (22 tests)
frontend/
  src/App.jsx         Dashboard, filters, view switching
  src/api.js          Fetch wrapper
  src/components/     AuthForm, EventCard, AdminPanel, MyBookings
docs/screenshots/     Application screenshots
prompts/              AI chat history (exported by the author)
```

## Setup and run

Prerequisites: Node.js 18+ and npm.

### Backend

```bash
cd backend
npm install
npm start          # http://localhost:4000  (SQLite file: backend/data.db)
```

Optional environment variables: `PORT` (default 4000), `DB_PATH`
(default `data.db`), `JWT_SECRET` (set a strong secret outside local dev).

A demo admin is seeded automatically:

- Email: `admin@example.com`
- Password: `admin123`

### Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxies /api to localhost:4000)
npm run build      # production build into frontend/dist
```

Register a normal user from the UI, or log in as the demo admin to create
events (Add event form), edit/delete them, and add seats.

## API

All `/api/events` and `/api/bookings` endpoints require
`Authorization: Bearer <token>`. Errors return `{ "error": "message" }`
with 400/401/403/404/409 as appropriate.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register `{name, email, password}` → `{token, user}` |
| POST | `/api/auth/login` | — | Login `{email, password}` → `{token, user}` |
| POST | `/api/events` | Admin | Create event (unique `eventCode`) |
| GET | `/api/events` | User | List upcoming events |
| GET | `/api/events/search` | User | Search by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| PUT | `/api/events/:id` | Admin | Update event (partial; code must stay unique) |
| DELETE | `/api/events/:id` | Admin | Delete event |
| POST | `/api/events/:id/book` | User | Book `{tickets}`; seats decrease, price snapshotted |
| POST | `/api/events/:id/add-seats` | Admin | Add `{seats}` to inventory |
| GET | `/api/bookings/me` | User | Logged-in user's bookings (with event details) |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel before start; seats returned; no double-cancel |

Event fields: `id`, `eventCode`, `name`, `venue`, `category`, `startsAt`
(ISO date-time), `ticketPrice`, `seatsAvailable`.
Booking fields: `id`, `userId`, `eventId`, `tickets`, `ticketPrice`
(at booking time), `totalPrice = ticketPrice × tickets`, `status`
(`CONFIRMED`/`CANCELLED`), `bookedAt`.

### Business rules enforced

- No two events share an event code (create and update both checked, 409).
- Tickets must be a whole number ≥ 1 and ≤ seats available; invalid
  requests change nothing (booking runs in a DB transaction).
- Past/started events cannot be booked; list and search show upcoming only.
- Cancellation: owner only, before the event starts, seats returned,
  a booking cannot be cancelled twice.

## Screenshots

![Login](docs/screenshots/login.svg)

![Dashboard — upcoming events with search & filters](docs/screenshots/dashboard.svg)

![My Bookings](docs/screenshots/my-bookings.svg)

## Test report

Backend tests were written first (RED: suite failed because the app did not
exist), then implemented to green. Run them with:

```bash
cd backend && npm test
```

Actual result (11 Dec 2026, Jest + Supertest, in-memory SQLite):

```
Test Suites: 1 passed, 1 total
Tests:       22 passed, 22 total
```

Coverage by area: auth (register, duplicate email, wrong password,
protected routes, seeded admin) — 5; events (admin-only create, duplicate
code on create/update, upcoming-only list, search by name/venue/category/
date/price, update/delete permissions, add-seats validation) — 6;
bookings (seat decrease + price snapshot, 5 invalid ticket counts with
seats unchanged, past-event rejection, own-bookings isolation, cancel
returns seats / owner-only / no double-cancel, no cancel after start,
unknown event 404) — 11.

Frontend production build (`cd frontend && npm run build`) succeeds.

## My AI Usage

> Note: "Muse Spark" here is Meta AI, the AI tool I used.


### Tools used

- **Muse Spark (Meta AI)** — used throughout this assessment under my
  direction.

### How I used it

- Generated the Jest + Supertest test suite first from the assessment's
  business rules (TDD red phase), then reviewed the cases against the spec.
- Generated backend boilerplate and implementation: Express routes, service
  layer, SQLite schema, JWT middleware, validation and error handling.
- Generated the React + Tailwind frontend components (auth form, event
  cards, admin panel, my-bookings) and this README.
- Helped verify the work: running the test suite, the frontend production
  build, seeding demo data, and capturing screenshots.
- Every AI-assisted commit carries a `Co-authored-by: Muse Spark
  <muse-spark@ai.invalid>` trailer, and the commit history shows the
  red → green progression.

### Reflection

AI sped up scaffolding and test writing significantly and helped enumerate
edge cases (invalid ticket counts, double cancellation, price snapshots).
The trade-off is that generated code must be read critically: I checked the
business rules against the spec myself, kept the service layer as the single
place rules are enforced, and verified behaviour through the automated
tests rather than trusting the generated code. I can explain the
architecture, the transaction boundaries around booking/cancellation, and
the testing strategy in the interview.
