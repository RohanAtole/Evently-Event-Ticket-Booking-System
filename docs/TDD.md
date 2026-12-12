# Evently — Test-Driven Development (TDD) Documentation

This document details the **Test-Driven Development (Red–Green–Refactor)** methodology, test architecture, test inventory, coverage analysis, and contributor guidelines for **Evently** (`backend/` Django REST API + `frontend/` React SPA).

---

## 1. TDD Philosophy & Workflow

Evently is built around a strict **Red–Green–Refactor** cycle so that business rules, permission boundaries, concurrency invariants, and UI state transitions are specified as executable tests before or alongside implementation:

```mermaid
flowchart LR
    R["1. RED<br/>Write failing test for<br/>API contract or UI state"] --> G["2. GREEN<br/>Implement minimal serializer,<br/>service, view, or component"]
    G --> RF["3. REFACTOR<br/>Extract atomic services &<br/>shared validators, re-run suite"]
    RF --> R
```

### Design Patterns Driven by TDD
- **Service-Layer Isolation**: Domain rules and atomic transactions live in [`backend/bookings/services.py`](../backend/bookings/services.py) and [`backend/events/services.py`](../backend/events/services.py), keeping DRF views thin and business logic easy to test across edge cases.
- **Strict Input Validation**: [`StrictPositiveIntField`](../backend/events/serializers.py#L8-L16) explicitly rejects booleans (`True`/`False`) and fractional floats (`1.5`, `"2.5"`), avoiding Python's `isinstance(True, int) == True` pitfall caught by parameterized negative tests.
- **Atomic Inventory & Concurrency Safety**: Seat mutations in `create_booking`, `cancel_booking`, and `AddSeatsView` run inside `transaction.atomic()` using `select_for_update()` row locks and database-level `F("seats_available")` expressions followed by `refresh_from_db()`.
- **Mockable External Gateways**: `create_razorpay_order` in [`backend/bookings/services.py`](../backend/bookings/services.py#L51-L85) is isolated so unit/API tests can mock Razorpay HTTP calls with `unittest.mock.patch` while still exercising real HMAC-SHA256 verification and atomic booking creation.

### Real Defects Caught by Test-First Verification
- **View Method Placement (`405 Method Not Allowed`)**: Writing `PUT /api/events/:id` tests first caught an accidental method placement issue inside `EventDetailView` before manual UI testing.
- **Stale ORM Attributes on Seat Updates**: Test assertions reloading events from the database (`refresh_from_db()`) caught stale in-memory ORM attributes overwriting decremented seat counts, leading to `F("seats_available")` updates.
- **Case-Insensitive `event_code` Uniqueness**: Testing `"LMF-2026"` followed by `"lmf-2026"` drove disabling DRF's default `UniqueValidator` (`validators=[]`) in [`EventSerializer`](../backend/events/serializers.py#L47-L63) in favor of `event_code__iexact` validation (excluding `self.instance` on updates).

---

## 2. Test Stack & Environment Configuration

### Backend (`backend/`)
| Tool / Setting | Value / Location | Purpose |
| :--- | :--- | :--- |
| Test Runner | `pytest` (`>=9.0,<10.0`), `pytest-django` (`>=4.11,<5.0`) | Discovers and runs Django API & model tests |
| Coverage Tool | `coverage` (`>=7.10,<8.0`) | Statement & missing-line coverage reporting |
| API Test Client | `rest_framework.test.APIClient` + `RefreshToken` | Authenticated JWT (`Bearer`) and anonymous HTTP assertions |
| Mocking | `unittest.mock.patch` | Stubs outbound Razorpay order API calls in `test_payment.py` |
| Pytest Config | [`backend/pytest.ini`](../backend/pytest.ini) | Sets `DJANGO_SETTINGS_MODULE = config.settings` and `python_files = test_*.py *_tests.py` |
| DB Isolation | [`backend/config/settings.py`](../backend/config/settings.py#L98-L123) | Sets `TESTING = 'pytest' in sys.modules` and forces `sqlite3` during test runs regardless of `.env` `DB_ENGINE` |
| Fast Password Hashing | [`backend/conftest.py`](../backend/conftest.py) | `autouse=True` `use_fast_password_hasher` fixture uses `MD5PasswordHasher` in tests for speed |

### Frontend (`frontend/`)
| Tool / Setting | Value / Location | Purpose |
| :--- | :--- | :--- |
| Test Runner | `vitest` (`^5.1.2`) | Fast Vite-native test execution (`vitest run`) |
| DOM Environment | `jsdom` (`^31.2.0`) | Browser-like DOM environment for React components |
| Component Testing | `@testing-library/react` (`^16.3.3`) | User-centric rendering, role queries, and `fireEvent` interactions |
| Matchers | `@testing-library/jest-dom` (`^8.0.0`) | Imported in [`frontend/src/setupTests.js`](../frontend/src/setupTests.js) (`toBeEnabled`, `toBeDisabled`, `toBeInTheDocument`) |
| Vitest Config | [`frontend/vite.config.js`](../frontend/vite.config.js#L15-L19) | Configures `environment: 'jsdom'`, `setupFiles: './src/setupTests.js'`, `globals: true` |

---

## 3. Running Tests & Coverage

### Backend Suite (from `backend/`)
```powershell
.\.venv\Scripts\python.exe -m coverage run -m pytest -v
.\.venv\Scripts\python.exe -m coverage report -m
```

### Frontend Suite & Build Verification (from `frontend/`)
```powershell
npm test
npm run lint
npm run build
```

---

## 4. Test Inventory & Coverage Matrix

### 4.1 Backend Test Suites (40 Tests across 8 Files)

#### A. Authentication (`backend/accounts/test_auth.py` — `TestAuthenticationAPI`, 8 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_register_user_returns_201_and_jwt_tokens` | `POST /api/auth/register` | Returns `201`, `access` & `refresh` JWTs, user profile (`is_admin=False`), persists DB user |
| `test_register_rejects_duplicate_username` | `POST /api/auth/register` | Returns `400` with `username` error when username already exists |
| `test_register_rejects_duplicate_email` | `POST /api/auth/register` | Returns `400` with `email` error when email already exists |
| `test_register_rejects_short_password` | `POST /api/auth/register` | Returns `400` with `password` error for short/weak password |
| `test_login_with_username_returns_jwt_tokens` | `POST /api/auth/login` | Authenticates by `username`, returns `200`, `access` & `refresh` tokens, `is_admin=False` |
| `test_login_with_email_returns_jwt_tokens` | `POST /api/auth/login` | Authenticates by `email`, returns `200` and JWT tokens |
| `test_login_rejects_invalid_credentials` | `POST /api/auth/login` | Returns `401` for wrong password |
| `test_me_endpoint_requires_authentication` | `GET /api/auth/me` | Returns `401` unauthenticated; `200` with `is_admin=True` for staff JWT |

#### B. Profile & Admin User Management (`backend/accounts/test_profile_users.py` — `TestProfileAndAdminUsersAPI`, 2 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_user_can_update_profile_and_change_password` | `PATCH /api/auth/me`, `POST /api/auth/change-password`, `POST /api/auth/login` | Updates `full_name` and `email`; rejects wrong `old_password` (`400`); updates password (`200`) and verifies login with new password |
| `test_admin_can_list_and_toggle_user_active_status` | `GET /api/auth/users`, `POST /api/auth/users/:id/toggle-status` | Rejects customer (`403`); admin lists users (`200`) and toggles `is_active` `False` → `True` |

#### C. Events CRUD & Seat Allocation (`backend/events/test_events.py` — `TestEventsCRUDAndSeatsAPI`, 7 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_unauthenticated_requests_are_rejected` | `GET/POST /api/events`, `PUT/DELETE /api/events/:id`, `POST /api/events/:id/add-seats` | All event endpoints reject unauthenticated requests with `401` |
| `test_non_admin_cannot_create_update_delete_or_add_seats` | `POST /api/events`, `PUT/DELETE /api/events/:id`, `POST /api/events/:id/add-seats` | Non-admin user receives `403` on all write/inventory mutations |
| `test_admin_can_create_event_and_duplicate_code_is_rejected` | `POST /api/events` | Creates event (`201`); rejects case-insensitive duplicate `event_code` (`LMF-2026` vs `lmf-2026`) with `400` |
| `test_create_rejects_negative_price_or_seats` | `POST /api/events` | Rejects negative `ticket_price` (`-10.00`) and negative `seats_available` (`-5`) with `400` |
| `test_list_events_returns_only_upcoming_events_by_default` | `GET /api/events` | Excludes past events and orders upcoming events chronologically (`UP-01`, `UP-02`) |
| `test_admin_can_update_and_delete_event_with_unique_code_check` | `PUT/DELETE /api/events/:id`, `GET /api/events` | Allows keeping own `event_code` on update (`200`), blocks colliding with another event's code (`400`), deletes event (`204`) |
| `test_admin_can_add_seats_and_invalid_seat_counts_fail` | `POST /api/events/:id/add-seats` | Atomically increments seats (`20` + `50` = `70`); rejects `0`, `-5`, `2.5`, `"ten"`, `True`, `None` (`400`) |

#### D. Event Search & Filtering (`backend/events/test_search.py` — `TestEventSearchAPI`, 6 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_search_requires_authentication` | `GET /api/events/search` | Unauthenticated search returns `401` |
| `test_search_by_name_and_excludes_past_events` | `GET /api/events/search?name=tech` | Case-insensitive `name` match excludes past events (`PAST-99`) |
| `test_search_by_venue_and_category` | `GET /api/events/search?venue=...`, `?category=...` | Filters accurately by `venue` substring and exact `category` |
| `test_search_by_price_range` | `GET /api/events/search?min_price=400&max_price=900` | Filters events inclusively within decimal price bounds |
| `test_search_by_date_range` | `GET /api/events/search?start_date=...&end_date=...` | Filters events within `YYYY-MM-DD` start/end day boundaries |
| `test_search_rejects_invalid_price_or_date` | `GET /api/events/search` | Rejects non-numeric `min_price=abc` and malformed `start_date=not-a-date` with `400` |

#### E. Categories & Admin Analytics (`backend/events/test_categories_analytics.py` — `TestCategoriesAndAnalyticsAPI`, 2 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_categories_crud_and_permissions` | `GET/POST /api/categories`, `PUT/DELETE /api/categories/:id` | Blocks customer `POST` (`403`); admin creates (`201`, auto-generates `slug`), rejects case-insensitive duplicate (`400`), updates (`200`), deletes (`204`); customer can list (`200`) |
| `test_admin_analytics_endpoint_summarizes_revenue_and_categories` | `GET /api/events/analytics` | Blocks customer (`403`); admin receives `total_events`, `total_tickets_sold`, `total_revenue`, `by_category`, and `by_event` |

#### F. Bookings & Cancellation (`backend/bookings/test_bookings.py` — `TestBookingsAndCancellationAPI`, 9 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_booking_endpoints_require_authentication` | `POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` | Rejects anonymous requests with `401` |
| `test_book_tickets_creates_confirmed_booking_and_decrements_seats` | `POST /api/events/:id/book`, `GET /api/bookings/me` | Creates `confirmed` booking (`201`), snapshots `total_price` (`1497.00` unaffected by later event price edits), decrements `seats_available` (`10` → `7`) |
| `test_book_rejects_invalid_ticket_counts_without_changing_seats` | `POST /api/events/:id/book` | Rejects `0`, `-2`, `1.5`, `"two"`, `True`, `None` (`400`) without altering `seats_available` |
| `test_book_rejects_more_tickets_than_available` | `POST /api/events/:id/book` | Rejects booking `11` tickets when `10` available (`400`); seats stay `10` |
| `test_book_rejects_past_event` | `POST /api/events/:id/book` | Rejects booking a past event (`400`); seats remain `15` |
| `test_my_bookings_only_returns_logged_in_users_bookings` | `GET /api/bookings/me` | Scopes booking list strictly to the authenticated user (`alice` vs `bob`) |
| `test_cancel_booking_enforces_ownership_restores_seats_and_blocks_double_cancel` | `POST /api/bookings/:id/cancel` | Rejects another user (`403`); owner cancels (`200`, restores seats `6` → `10`); blocks duplicate cancel (`400`) |
| `test_cannot_cancel_booking_after_event_started` | `POST /api/bookings/:id/cancel` | Rejects cancellation after `event.date_time` passes (`400`); seats unchanged |
| `test_admin_all_bookings_endpoint_requires_admin` | `GET /api/bookings/all` | Rejects customer (`403`); admin retrieves platform bookings (`200`) |

#### G. Gate Check-In (`backend/bookings/test_checkin.py` — `TestCheckInAPI`, 2 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_admin_can_verify_and_check_in_valid_booking_once` | `POST /api/bookings/check-in` | Rejects customer (`403`); admin checks in valid `booking_reference` (`200`, sets `checked_in=True` & `checked_in_at`); rejects second check-in (`400`) |
| `test_cannot_check_in_cancelled_or_unknown_booking` | `POST /api/bookings/check-in` | Rejects `cancelled` booking (`400`) and unknown reference `EVT-NOPE999` (`404`) |

#### H. Razorpay Payment Integration (`backend/bookings/test_payment.py` — `TestRazorpayPaymentAPI`, 4 tests)
| Test Case | Endpoints Exercised | Verified Behavior & Assertions |
| :--- | :--- | :--- |
| `test_payment_endpoints_require_authentication` | `POST /api/bookings/payment/create-order`, `POST /api/bookings/payment/verify` | Rejects unauthenticated calls (`401`) |
| `test_create_order_validates_seats_and_returns_public_key_only` | `POST /api/bookings/payment/create-order` | Rejects overbooking (`99` > `20`, `400`); with mocked `create_razorpay_order`, returns `order_id`, `amount`, `currency`, and public `key_id` without exposing `RAZORPAY_KEY_SECRET` |
| `test_verify_payment_rejects_invalid_signature_without_booking` | `POST /api/bookings/payment/verify` | Rejects tampered HMAC signature (`400`), keeps `seats_available == 20` and `Booking.objects.count() == 0` |
| `test_verify_payment_with_valid_signature_creates_booking_and_decrements_seats` | `POST /api/bookings/payment/verify` | Validates real HMAC-SHA256 `order_id|payment_id` digest, creates `Booking` (`201`) with `payment_id` & `payment_order_id`, decrements seats (`20` → `17`) |

---

### 4.2 Frontend Test Suite (`frontend/src/App.test.jsx` — 5 Tests)

| Describe Block | Test Case | Verified Component Behavior |
| :--- | :--- | :--- |
| `EventCard component` | `enables Book button and triggers Details callback for upcoming event` | Verifies `Book` button is enabled and triggers `onBook`; `Details` button triggers `onViewDetails` |
| `EventCard component` | `disables Book button when event is sold out` | Renders `Sold Out` disabled button when `seats_available === 0` |
| `EventCard component` | `disables Book button when event has already started` | Renders `Event Started` disabled button when `date_time` is in the past |
| `AuthModal component` | `switches between Login and Register modes` | Toggles from `Welcome back` login view to `Create your account` registration form with email field |
| `BookingModal 2-step checkout flow` | `advances from ticket selection to checkout summary with live total` | Increments ticket count (`₹1,000`), advances to `Step 2 of 2` (`Razorpay Checkout`, `Pay ₹1,000 with Razorpay`), and switches payment mode to `Instant Direct Booking` (`Confirm Booking (₹1,000)`) |

---

## 5. Observed Test Execution & Coverage Results

Verified on the current codebase:

### Backend (`pytest` + `coverage`)
- **Command**: `.\.venv\Scripts\python.exe -m coverage run -m pytest -v` and `.\.venv\Scripts\python.exe -m coverage report -m` (from `backend/`)
- **Outcome**: **`40 passed in 8.29s`** (`0` failed, `0` skipped)
- **Overall Coverage**: **`96%`** (`1295` statements, `47` missed)

| Module | Statements | Missed | Coverage | Notes on Missed Lines |
| :--- | :---: | :---: | :---: | :--- |
| `accounts/` (all modules + tests) | 256 | 4 | 96%–100% | Defensive branches in `serializers.py` (46, 85, 109) & `views.py` (111) |
| `bookings/models.py`, `serializers.py`, `views.py`, `urls.py`, `admin.py`, `apps.py`, migrations | 147 | 2 | 96%–100% | `__str__` in `models.py` (52); `?event_id=` filter branch in `views.py` (107) |
| `bookings/services.py` | 88 | 19 | 78% | Lines `54-85` (live HTTP call to `api.razorpay.com/v1/orders`, intentionally mocked in tests) and missing-key/empty-ref guards (`93`, `101`, `122`, `165`) |
| `bookings/test_*.py` | 233 | 0 | 100% | All assertions executed |
| `events/` (all modules + tests) | 519 | 20 | 92%–100% | `__str__` methods, `PATCH` partial-update path (`views.py` 62–66), `include_past` admin filter (`views.py` 51–52), blank-input/date-edge guards |
| `config/` + `conftest.py` | 52 | 2 | 86%–100% | `config/settings.py` (102, MySQL config block skipped when `TESTING=True`) & `config/urls.py` (9) |

### Frontend (`Vitest`)
- **Command**: `npm test` (from `frontend/`)
- **Outcome**: **`1 passed (1)` test file, `5 passed (5)` tests in `16.98s`** (`src/App.test.jsx`)

---

## 6. Contributor TDD Checklist for New Features

When adding a new endpoint, business rule, or UI workflow to Evently:

1. **Specify the Contract First (Red)**:
   - Backend: Add a new test method in the appropriate `test_*.py` file under `backend/accounts/`, `backend/events/`, or `backend/bookings/` covering:
     - Unauthenticated (`401`) and unauthorized role/ownership (`403`) checks.
     - Boundary and malformed input validation (`400`), including `StrictPositiveIntField` edge cases (`0`, negative, float, boolean, `None`).
     - Happy path (`200`/`201`/`204`) plus post-condition DB state (`refresh_from_db()`).
   - Frontend: Add component/flow tests in [`frontend/src/App.test.jsx`](../frontend/src/App.test.jsx) (or a co-located `*.test.jsx`) asserting accessible roles (`getByRole`), disabled states, and user interactions.
2. **Confirm Failure**: Run `pytest -v` or `npm test` and verify the new test fails for the expected reason.
3. **Implement Minimum Passing Code (Green)**: Keep views thin and place atomic DB mutations inside `services.py` wrapped in `transaction.atomic()` + `select_for_update()`.
4. **Refactor & Verify Full Suite**: Remove duplication, run `coverage run -m pytest -v` + `coverage report -m` in `backend/`, and run `npm test`, `npm run lint`, and `npm run build` in `frontend/`.
