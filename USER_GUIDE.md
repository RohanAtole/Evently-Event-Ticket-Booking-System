# Evently — Website Operations, Credentials & Role Working Guide

This guide explains how to run and operate the **Evently** Event Ticket Booking System, lists all login credentials, defines what each user role can do, and explains how every feature works end-to-end.

---

## 1. How to Start & Open the Website

Evently has two parts that run together locally:

1. **Backend API & MySQL Database (`backend/`)** — Django + DRF + JWT + MySQL 8.0 (`evently_db`) on `http://127.0.0.1:8000`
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

Running `seed_evently` creates two ready-to-use accounts in the active database (`evently_db` on MySQL when `DB_ENGINE=mysql`):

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
| View Landing Page (Hero + 8 Category Cards) | Yes | — | — |
| Register / Log In (`POST /api/auth/register`, `/login`) | Yes | Yes | Yes |
| Edit Profile & Change Password (`PATCH /api/auth/me`, `/change-password`) | No (`401`) | Yes | Yes |
| Browse Upcoming Events & Event Details (`GET /api/events`) | No (`401`) | Yes | Yes |
| Search & Filter Events (`GET /api/events/search`) | No (`401`) | Yes | Yes |
| Book Tickets via 2-Step Checkout (`POST /api/events/:id/book`) | No (`401`) | Yes | Yes |
| View Own Bookings, Digital Pass & Cancel (`GET /api/bookings/me`, `/cancel`) | No (`401`) | Yes | Yes |
| Access **Admin Portal** Governance Console | No | No | Yes |
| Create / Update / Delete Events & Add Seats (`/api/events`) | No (`401`) | Forbidden (`403`) | Yes |
| Manage Categories (`POST`, `PUT`, `DELETE /api/categories`) | No (`401`) | Forbidden (`403`) | Yes |
| Manage Users & Activate/Deactivate Accounts (`/api/auth/users`) | No (`401`) | Forbidden (`403`) | Yes |
| Audit All Bookings & Export CSV (`/api/bookings/all`) | No (`401`) | Forbidden (`403`) | Yes |
| Gate QR / Reference Check-In (`POST /api/bookings/check-in`) | No (`401`) | Forbidden (`403`) | Yes |
| View Revenue & Category Analytics (`/api/events/analytics`) | No (`401`) | Forbidden (`403`) | Yes |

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

### C. Booking Tickets & Razorpay Payment (`bookings` app + `BookingModal.jsx`)
1. Clicking **Book** opens the **Select Tickets** modal showing venue, date/time, available seats, and a `- / +` ticket stepper (`1` up to `seats_available`), followed by **Step 2: Payment & Checkout**.
2. **Payment Methods**:
   - **Razorpay Checkout (Test Mode)**: Calls `POST /api/bookings/payment/create-order` (which uses server-side `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` from `backend/.env` and returns only the public `key_id`), opens Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js`), and verifies the HMAC-SHA256 signature via `POST /api/bookings/payment/verify` before confirming the booking.
   - **Instant Direct Booking**: Calls `POST /api/events/:id/book` with `{ "tickets": <count> }` directly.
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

### E. Customer Profile & Account Settings (`ProfilePage.jsx`)
Clicking **Profile** in the top navigation bar opens your account settings:
1. **Edit Profile (`PATCH /api/auth/me`)**: Update `full_name` and `email` (validating unique email).
2. **Change Password (`POST /api/auth/change-password`)**: Verifies your current password before saving the new password.
3. **Notification Preferences**: Toggle Digital Ticket receipts, reminders, and curated picks.

### F. Admin & Operations Governance Console (`AdminDashboardPage.jsx`)
When logged in as `admin`, an **Admin Portal** tab appears in the top navigation bar with a 7-section Governance Sidebar:
1. **Platform Overview**: 4 KPI metrics (*Total Events*, *Seats Available*, *Tickets Sold*, *Gross Revenue*), Revenue by Category bars, and Recent Bookings.
2. **Events & Inventory**: Filter (*All*, *Upcoming*, *Sold Out*, *Past*), Create/Edit Event (`POST`/`PUT /api/events` with unique `event_code`), `+ Seats` (`POST /api/events/:id/add-seats`), and Delete (`DELETE /api/events/:id`).
3. **Categories**: Full CRUD table (`GET`/`POST`/`PUT`/`DELETE /api/categories`) showing live event counts per category and Active/Hidden toggle.
4. **Users**: Lists all registered users (`GET /api/auth/users`), lets you inspect user details & booking count, and **Activate / Deactivate** customer accounts (`POST /api/auth/users/:id/toggle-status`).
5. **Bookings & Payments**: Searchable ledger across all bookings (`GET /api/bookings/all`), inspect booking details modal, and **Export CSV**.
6. **Gate Check-in & Attendees**: Enter any `EVT-XXXXXXXX` booking reference (or click **Check-in** on a confirmed attendee row) to call `POST /api/bookings/check-in`. Blocks cancelled, unknown, or already-used tickets and exports attendee CSVs.
7. **Reports & Analytics**: Per-event tickets sold, seats remaining, and gross revenue (`GET /api/events/analytics`) with **Export CSV Report**.

---

## 5. Common Troubleshooting

- **`ModuleNotFoundError: No module named 'corsheaders'`**: You ran global `python` instead of `backend\.venv`. Always run `.\.venv\Scripts\python.exe manage.py ...` from `backend\`.
- **Opening `http://127.0.0.1:8000` shows JSON instead of the UI**: Port `8000` is the Django API server. Start `npm run dev` in `frontend/` and open **`http://localhost:5173`**.
- **Reset / Re-seed Demo Data**: In MySQL Workbench (or CLI), drop/recreate `evently_db` (`CREATE DATABASE evently_db CHARACTER SET utf8mb4;`) and re-run `migrate` + `seed_evently`.
