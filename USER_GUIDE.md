# Evently — Website Operations, Credentials & Role Working Guide

This guide explains how to run and operate the **Evently** Event Ticket Booking System, lists all login credentials, defines what each user role can do, and explains how every feature works end-to-end.

---

## 1. How to Start & Open the Website

Evently has two parts that run together locally:

1. **Backend API & SQLite Database (`backend/`)** — Django + DRF + JWT on `http://127.0.0.1:8000`
2. **Frontend Web App (`frontend/`)** — React + Vite + Tailwind CSS on `http://localhost:5173`

### Terminal 1 — Start the Backend (using the virtual environment)
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_evently
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```
- Visiting `http://127.0.0.1:8000/` shows a JSON status summary of the API.

### Terminal 2 — Start the Frontend
```powershell
cd frontend
npm run dev
```
- Open **`http://localhost:5173`** in your browser to use the website.
- Vite automatically forwards `/api/*` requests from `localhost:5173` to `127.0.0.1:8000`.

---

## 2. All User Login Credentials

Running `seed_evently` creates two ready-to-use accounts in `backend/db.sqlite3`:

| Role | Username | Email | Password | Quick Login Button in UI |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin@evently.in` | `Admin@123` | **Admin Demo** (in Log In modal) |
| **Customer** | `ananya` | `ananya@evently.in` | `Customer@123` | **Customer Demo** (in Log In modal) |

### Creating Additional Users
- **New Customer**: Click **Create Account** (or **Log In → Register**) on the website and fill in `Username`, `Email`, optional `Full Name`, and `Password` (minimum 6 characters).
- **New Admin** (CLI): Run from `backend/`:
  ```powershell
  .\.venv\Scripts\python.exe manage.py createsuperuser
  ```

---

## 3. Who Does What (Roles & Permissions Matrix)

| Capability | Visitor (Not Logged In) | Customer (`is_admin: false`) | Admin (`is_admin: true`) |
| :--- | :---: | :---: | :---: |
| View Landing Page | Yes | — | — |
| Register / Log In (`POST /api/auth/register`, `/login`) | Yes | Yes | Yes |
| Browse Upcoming Events (`GET /api/events`) | No (`401`) | Yes | Yes |
| Search & Filter Events (`GET /api/events/search`) | No (`401`) | Yes | Yes |
| Book Tickets (`POST /api/events/:id/book`) | No (`401`) | Yes | Yes |
| View Own Bookings & Digital Ticket (`GET /api/bookings/me`) | No (`401`) | Yes | Yes |
| Cancel Own Upcoming Booking (`POST /api/bookings/:id/cancel`) | No (`401`) | Yes | Yes |
| Access **Admin Portal** UI | No | No | Yes |
| Create / Update / Delete Events (`POST`, `PUT`, `DELETE /api/events`) | No (`401`) | Forbidden (`403`) | Yes |
| Add Seats to Event (`POST /api/events/:id/add-seats`) | No (`401`) | Forbidden (`403`) | Yes |
| View Past Events (`?include_past=true`) & All User Bookings (`/api/bookings/all`) | No (`401`) | Forbidden (`403`) | Yes |

---

## 4. Detailed Working of Every Feature

### A. Authentication & JWT Session (`accounts` app + `AuthContext.jsx`)
1. When a user logs in (using **username or email** + password) or registers, Django validates the credentials and issues **JWT `access` (12h) and `refresh` (7d) tokens** along with the user profile (`id`, `username`, `email`, `full_name`, `is_admin`).
2. The React app stores the tokens in `localStorage` (`evently_access_token`, `evently_refresh_token`) and attaches `Authorization: Bearer <access>` to every API call.
3. On page refresh, `AuthContext` calls `GET /api/auth/me` to restore the active user session. Clicking **Log Out** clears local tokens and returns to the Landing Page.

### B. Exploring, Searching & Filtering Events (`events` app + `ExploreEventsPage.jsx`)
1. **Default Listing (`GET /api/events`)**: Returns only upcoming events (`date_time > now`), sorted soonest-first.
2. **Search & Filters (`GET /api/events/search`)**: Users can filter by:
   - **Event name** (`name`)
   - **Venue / City** (`venue`)
   - **Category chips** (`conference`, `concert`, `sports`, `theatre`, `workshop`, `festival`, or `All Categories`)
   - **Date range** (`start_date` to `end_date`)
   - **Price range** (`min_price` to `max_price`)
3. **Sorting**: Results can be sorted in the UI by *Soonest First*, *Price: Low to High*, *Price: High to Low*, or *Most Seats*.
4. **Card Button States (`EventCard.jsx`)**:
   - **Book**: Enabled when the event is in the future and `seats_available > 0`.
   - **Sold Out** (disabled): Shown when `seats_available === 0` (e.g., the seeded *Creative Design Workshop*).
   - **Event Started** (disabled): Shown if `date_time <= now`.

### C. Booking Tickets (`bookings` app + `BookingModal.jsx`)
1. Clicking **Book** opens the **Select Tickets** modal showing venue, date/time, available seats, and a `- / +` ticket stepper (`1` up to `seats_available`).
2. Submitting calls `POST /api/events/:id/book` with `{ "tickets": <count> }`.
3. **Backend Business Rules (Atomic)**:
   - Rejects non-integer, `<= 0`, boolean, or float ticket counts (`400 Bad Request`).
   - Rejects past/started events (`400 Bad Request`).
   - Locks the event row in SQLite via `transaction.atomic()` + `select_for_update()`.
   - Rejects requests exceeding `seats_available` (`400 Bad Request`) without modifying seats.
   - Deducts `tickets` from `seats_available`, calculates and snapshots `total_price = ticket_price * tickets` (so future ticket price changes never alter past booking totals), generates a unique `booking_reference` (e.g., `EVT-F60B0981`), and saves the booking with `status = "confirmed"`.

### D. My Bookings, Digital Pass & Cancellation (`MyBookingsPage.jsx` + `DigitalTicketModal.jsx`)
1. **My Bookings (`GET /api/bookings/me`)**: Shows only the logged-in user's bookings, with tabs (`All`, `Confirmed`, `Cancelled`) and search by booking reference, event name, or venue.
2. **View Ticket**: Opens the **Digital Pass** modal displaying a QR pass icon, `booking_reference`, event date/time, venue, ticket count, and total paid.
3. **Cancel Booking (`POST /api/bookings/:id/cancel`)**:
   - Available only when `status === "confirmed"` and the event has not started (`can_cancel === true`).
   - Backend enforces:
     - **Ownership**: Only the booking owner can cancel (`403 Forbidden` for anyone else).
     - **Single cancellation**: Already-cancelled bookings cannot be cancelled twice (`400 Bad Request`).
     - **Before event start**: Past/started event bookings cannot be cancelled (`400 Bad Request`).
   - Atomically marks `status = "cancelled"` and adds `booking.tickets` back to `event.seats_available`.

### E. Admin Governance Console (`AdminDashboardPage.jsx` + `EventFormModal.jsx` + `AddSeatsModal.jsx`)
When logged in as `admin`, an **Admin Portal** tab appears in the top navigation bar:
1. **KPI Overview**: Displays *Total Events*, *Seats Available*, *Confirmed Bookings*, and *Gross Revenue* across the platform.
2. **Create Event (`POST /api/events`)**: Opens a form for `event_code`, `name`, `venue`, `category`, `date_time`, `ticket_price`, `seats_available`, `description`, optional `image_url`, and `is_featured`. Rejects duplicate `event_code` values (case-insensitive) with a clear validation error.
3. **Edit Event (`PUT /api/events/:id`)**: Updates event details while preserving unique `event_code` validation against other events.
4. **Add Seats (`+ Seats` → `POST /api/events/:id/add-seats`)**: Offers `+25`, `+50`, `+100` presets or a custom positive whole number and atomically increments `seats_available`.
5. **Delete Event (`DELETE /api/events/:id`)**: Prompts for confirmation and removes the event.
6. **All Bookings Tab (`GET /api/bookings/all`)**: Audits every customer booking across the platform with reference ID, customer username, event, ticket count, total, and status.

---

## 5. Common Troubleshooting

- **`ModuleNotFoundError: No module named 'corsheaders'`**: You ran global `python` instead of `backend\.venv`. Always run `.\.venv\Scripts\python.exe manage.py ...` from `backend\`.
- **Opening `http://127.0.0.1:8000` shows JSON instead of the UI**: Port `8000` is the Django API server. Start `npm run dev` in `frontend/` and open **`http://localhost:5173`**.
- **Reset / Re-seed Demo Data**: Stop the backend, delete `backend/db.sqlite3`, and re-run `migrate` + `seed_evently`.
