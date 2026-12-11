# evently. — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Python (Django + Django REST Framework + SimpleJWT + SQLite)** and **React + Vite + Tailwind CSS**, following **Test-Driven Development (Red–Green–Refactor)**, SOLID architecture, and the Evently design system.

---

## Key Features

### Backend REST API (Django + DRF + SQLite + JWT)
- **JWT Authentication**: User registration (`POST /api/auth/register`), login by username or email (`POST /api/auth/login`), and profile lookup (`GET /api/auth/me`).
- **Protected Event Management**:
  - `GET /api/events`: List all upcoming events ordered chronologically (supports `?include_past=true` for admins).
  - `GET /api/events/search`: Multi-criteria filtering by `name`, `venue`, `category`, `start_date`/`end_date`, and `min_price`/`max_price`.
  - `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`: Admin-only CRUD with strict case-insensitive **unique `event_code`** enforcement.
  - `POST /api/events/:id/add-seats`: Admin-only atomic seat allocation using database row locking (`select_for_update()`).
- **Atomic Bookings & Cancellation**:
  - `POST /api/events/:id/book`: Validates whole-number ticket count (`>= 1` and `<= seats_available`), rejects past/started events, snapshots `total_price = ticket_price * tickets`, and atomically decrements `seats_available`.
  - `GET /api/bookings/me`: Lists the authenticated user's bookings with status (`confirmed` / `cancelled`) and `booking_reference`.
  - `POST /api/bookings/:id/cancel`: Enforces booking ownership (`403` for other users), blocks post-start or duplicate cancellations (`400`), marks booking `cancelled`, and atomically restores seats.
  - `GET /api/bookings/all`: Admin-only platform booking audit endpoint.

### Frontend SPA (React + Tailwind CSS)
- **Evently Editorial Design**: Built with `#064E3B` Deep Forest Green, `#B9F75B` Vibrant Lime, `#F8F7F2` Warm Ivory, `Playfair Display` headings, `DM Sans` body typography, and custom local SVG category illustrations.
- **Landing & Auth Flow**: Editorial landing showcase with tabbed Login / Registration modal and one-click Demo Customer / Demo Admin sign-in.
- **Explore & Search Dashboard**: Live event grid with name/venue search, category filter chips, date range & price range filters, and sorting.
- **Booking & Digital Ticket**: Interactive ticket count stepper with live total calculation, instant booking confirmation, and QR Digital Pass modal. Disabled button states for **Sold Out** and **Event Started** events.
- **My Bookings**: Filterable booking tabs (`All`, `Confirmed`, `Cancelled`), search by reference/event, digital pass viewer, and self-service cancellation.
- **Admin Governance Console**: KPI metrics, full Event Create/Edit/Delete workflows, quick `+ Seats` allocation modal, and platform-wide bookings table.

---

## Project Structure

```text
Event Ticket Booking Project/
├── backend/
│   ├── accounts/          # User registration, JWT login, profile serializer & tests
│   ├── bookings/          # Booking model, atomic booking/cancel services, views & tests
│   ├── config/            # Django settings, JWT config, root URL routing
│   ├── events/            # Event model, CRUD, search filter service, seed_evently & tests
│   ├── conftest.py        # Fast password hasher fixture for pytest runs
│   ├── manage.py
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── public/art/        # Local Evently SVG editorial illustrations & favicon
│   ├── src/
│   │   ├── api/           # Fetch API client with JWT Authorization header
│   │   ├── components/    # Navbar, EventCard, AuthModal, BookingModal, DigitalTicketModal, Admin modals
│   │   ├── context/       # AuthContext for session & token persistence
│   │   ├── pages/         # LandingPage, ExploreEventsPage, MyBookingsPage, AdminDashboardPage
│   │   ├── utils/         # Date, currency, category & image helpers
│   │   └── App.test.jsx   # Vitest + Testing Library component tests
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/screenshots/      # Live application screenshots
├── prompts/               # Raw AI conversation transcript
├── .gitignore
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- Python 3.11+ (tested on Python 3.13)
- Node.js 18+ and npm (tested on Node v22)

### 1. Backend Setup (Django + SQLite)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

python manage.py migrate
python manage.py seed_evently
python manage.py runserver 127.0.0.1:8000
```

> **Demo Accounts (created by `seed_evently`)**:
> - **Customer**: `ananya` / `Customer@123`
> - **Admin**: `admin` / `Admin@123`

### 2. Frontend Setup (React + Vite + Tailwind)

Open a second terminal from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Visit **http://localhost:5173**. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Screenshots

### Landing Page
![Evently Landing Page](docs/screenshots/01-landing-page.png)

### Authentication Modal (Login / Register + Demo Access)
![Login Modal](docs/screenshots/02-login-modal.png)

### Explore Events & Multi-Criteria Search
![Explore Events](docs/screenshots/03-explore-events.png)

### Ticket Selection & Checkout Modal
![Booking Modal](docs/screenshots/04-booking-modal.png)

### My Bookings & Cancellation
![My Bookings](docs/screenshots/05-my-bookings.png)

### Digital QR Ticket Pass
![Digital Ticket Pass](docs/screenshots/06-digital-ticket.png)

### Admin Governance Console
![Admin Dashboard](docs/screenshots/07-admin-dashboard.png)

### Event Details Page
![Event Details](docs/screenshots/08-event-details.png)

### Admin Category Management
![Admin Categories](docs/screenshots/09-admin-categories.png)

### Gate Check-in & Attendees
![Gate Check-in](docs/screenshots/10-admin-checkin.png)

---

## Test Report

### Backend Suite (`pytest` + `coverage`)

Executed from `backend/`:

```powershell
.\.venv\Scripts\python.exe -m coverage run -m pytest -v
.\.venv\Scripts\python.exe -m coverage report -m
```

- **Result**: `36 passed in 5.12s` (0 failed, 0 skipped)
- **Coverage**: **98% total** (`1,132` statements, `28` missed)
  - `accounts/test_auth.py`: 8 tests passing (registration, duplicate username/email, password length, username & email login, invalid credentials, `/api/auth/me` JWT guard)
  - `accounts/test_profile_users.py`: 2 tests passing (profile edit, password change, admin user list & activate/deactivate toggle)
  - `events/test_events.py`: 7 tests passing (auth & admin RBAC guards, unique `event_code`, negative price/seats rejection, upcoming-only default listing, update/delete, `add-seats` validation)
  - `events/test_search.py`: 6 tests passing (auth guard, name, venue, category, date range, price range, invalid parameter rejection)
  - `events/test_categories_analytics.py`: 2 tests passing (category CRUD + uniqueness + permissions, revenue/category analytics aggregation)
  - `bookings/test_bookings.py`: 9 tests passing (auth guard, booking creation & price snapshot, invalid ticket counts, overbooking, past events, user isolation on `/api/bookings/me`, ownership on cancel, seat restoration, double-cancel & post-start cancellation prevention, admin `/api/bookings/all`)
  - `bookings/test_checkin.py`: 2 tests passing (gate check-in verification, duplicate/cancelled/unknown ticket rejection)

### Frontend Suite (`Vitest` + `vite build`)

Executed from `frontend/`:

```powershell
npm test
npm run build
```

- **Vitest Result**: `5 passed` (`src/App.test.jsx` — `EventCard` enabled + Details callback, sold-out disabled, event-started disabled, `AuthModal` Login/Register tab switching, and `BookingModal` 2-step checkout flow)
- **Production Build**: `vite build` succeeded cleanly (`dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js`)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini 4 Hydrogen)** — used inside the IDE workspace for test-first design, implementation, debugging, and documentation.

### How AI Was Used
1. **Architecture & TDD Planning**: Used Antigravity to map the kata specifications into Django apps (`accounts`, `events`, `bookings`) and define strict Red–Green–Refactor test suites before writing models or views.
2. **Backend Implementation**: Generated initial serializers, atomic service functions (`select_for_update()`), and pytest suites, while manually reviewing and tightening edge cases (strict integer/boolean validation, case-insensitive `event_code` uniqueness, and optional trailing slashes in Django URLs).
3. **Frontend Design Translation**: Extracted the Evently color palette, typography, and component patterns from the provided Stitch HTML files and built modular React + Tailwind components, replacing broken external image links with local SVG editorial illustrations.
4. **Live End-to-End Verification**: Ran headless Chrome automation via Puppeteer to verify every user and admin journey against the live Django + SQLite server with zero console errors and capture application screenshots.

### Reflection on AI Impact
- Following a strict **Red–Green–Refactor** workflow alongside AI prevented "blind code generation": writing failing tests first caught real issues immediately—such as an accidental method placement inside `EventDetailView` returning `405` on `PUT`, and stale ORM instance attributes overwriting decremented seats in tests.
- Visual screenshot inspection caught expired external CDN image URLs that automated API tests alone would not have flagged, reinforcing the value of pairing automated tests with live browser verification.
