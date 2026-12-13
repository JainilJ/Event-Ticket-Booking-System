<img width="1901" height="932" alt="image" src="https://github.com/user-attachments/assets/be341f2a-3d6c-45df-865a-fc064503395d" /># Event Ticket Booking System (TicketFlow)

A full-stack Event Ticket Booking System built using strict Test-Driven Development (TDD), clean MVC + Service layered architecture, TypeScript, Express, Drizzle ORM, PostgreSQL, and React + Tailwind CSS.

## Project Overview
- **Backend:** RESTful API with JWT authentication, role-based access control (`admin` / `user`), event management, multi-criteria search/filtering, pessimistic row-level locking (`SELECT ... FOR UPDATE`), idempotent ticket booking (`Idempotency-Key`), and transactional cancellations.
- **Frontend:** Glassmorphic Single-Page Application (SPA) built with React, Vite, and Tailwind CSS covering authentication, live event browsing & search, interactive booking modal, booking passbook & cancellations, and an admin control hub.
- **Architecture & Decisions:** See [docs/architecture.md](docs/architecture.md) and [docs/decisions/](docs/decisions/).

## Concurrency & Idempotency Guarantees
- **Zero Overselling (`POST /api/events/:id/book`, `POST /api/events/:id/add-seats`):** Transactions lock the target `events` row with `SELECT ... FOR UPDATE` before validating availability or mutating `seats_available`.
- **Deadlock Freedom (`events -> bookings` lock ordering):** Every transaction touching both tables (`bookTickets`, `cancelBooking`, `softDeleteEvent`) locks `events` before `bookings`.
- **Idempotent Retries (`Idempotency-Key`):** Client requests supplying `Idempotency-Key` are deduplicated per user via a unique index on `(user_id, idempotency_key)` and pre/post-lock checks. Safe replays return `200 OK` with `X-Idempotent-Replay: true`; reusing a key with different `eventId` or `tickets` returns `409 Conflict`.
- **Historical Price Snapshotting & Soft-Delete Cascade:** `bookings.total_price` is snapshotted in integer cents at booking time. Deleting an upcoming event soft-deletes the event (`deleted_at`) and cancels its `confirmed` upcoming bookings in one transaction while preserving past-event history.

## Setup & Running Locally

### Prerequisites
- Node.js 20+ and npm
- Docker Desktop (for PostgreSQL dev and test instances)

### 1. Start PostgreSQL Databases
```bash
docker compose up -d
```
This starts:
- Development DB on `localhost:5434` (`event_booking_dev`)
- Test DB on `localhost:5433` (`event_booking_test`)

### 2. Configure & Run Backend
Create `backend/.env` (optional; defaults in `backend/src/config/env.ts` match `docker-compose.yml`):
```env
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5434/event_booking_dev
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5433/event_booking_test
JWT_SECRET=replace-with-a-strong-secret-at-least-16-chars
JWT_EXPIRES_IN=24h
ADMIN_NAME=TicketFlow Admin
ADMIN_EMAIL=admin@ticketflow.com
ADMIN_PASSWORD=Admin@12345
```

Install dependencies, push the Drizzle schema, seed the admin user, and start the API:
```bash
cd backend
npm install
npx drizzle-kit push --force
npm run db:seed
npm run dev
```

To push schema to the test database as well:
```bash
# PowerShell
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5433/event_booking_test"; npx drizzle-kit push --force
```

### 3. Configure & Run Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server proxies `/api` requests to `http://localhost:4000`.

## API Reference

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Database health check |
| `POST` | `/api/auth/register` | Public | Register a standard user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |
| `GET` | `/api/events` | Authenticated | List upcoming non-deleted events |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `POST` | `/api/events` | Admin | Create an upcoming event (unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event fields |
| `DELETE` | `/api/events/:id` | Admin | Soft-delete event and auto-cancel upcoming confirmed bookings |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (supports `Idempotency-Key` header) |
| `POST` | `/api/events/:id/add-seats` | Admin | Replenish `seatsAvailable` transactionally |
| `GET` | `/api/bookings/me` | Authenticated | List caller's bookings newest-first (includes soft-deleted events) |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel upcoming confirmed booking and restore seats |

## Test Report

All automated suites run against real PostgreSQL (`localhost:5433`) for backend integration/concurrency tests and `jsdom` + React Testing Library for frontend UI flows.

### Run Tests & Builds
```bash
# Backend
cd backend
npm run typecheck
npm run build
npm run test:coverage

# Frontend
cd frontend
npm run typecheck
npm run build
npm run test:coverage
```

### Latest Verified Results
- **Backend (`vitest run --coverage`):** 12 test files passed, **69 / 69 tests passed**
  - Coverage: **92.90% Statements**, **87.90% Branches**, **91.17% Functions**, **92.90% Lines** (`booking.service.ts`: 96.72% lines, `event.service.ts`: 92.73% lines)
  - TypeScript typecheck (`tsc --noEmit`) and build (`tsc`): passed with 0 errors
- **Frontend (`vitest run --coverage`):** 6 test files passed, **32 / 32 tests passed**
  - Coverage: **96.61% Statements**, **88.18% Branches**, **90.56% Functions**, **96.61% Lines**
  - Production build (`tsc --noEmit && vite build`): passed (`dist/assets/index-OXsMqXqB.js` 242.99 kB)

## Screenshots of Working Application
<img width="1905" height="928" alt="image" src="https://github.com/user-attachments/assets/e5b604da-7eee-4c05-8cd6-ecf2bebd512f" />
<img width="1917" height="927" alt="image" src="https://github.com/user-attachments/assets/4bf77807-f258-4a7a-9acc-88ce11f049f5" />
<img width="1902" height="932" alt="image" src="https://github.com/user-attachments/assets/dea4d5e5-08d6-44cc-8a94-dfaad140f02c" />
<img width="1897" height="931" alt="image" src="https://github.com/user-attachments/assets/cc4c0cf7-e35f-4099-89f6-1f506cab324f" />
<img width="1901" height="932" alt="image" src="https://github.com/user-attachments/assets/cade106c-cce2-4eb2-80c0-849663324835" />
<img width="1901" height="930" alt="image" src="https://github.com/user-attachments/assets/33eb3427-dd9f-49c0-9644-457612a4ca59" />
<img width="1917" height="927" alt="image" src="https://github.com/user-attachments/assets/f910b922-3036-4739-b9a3-9e71b5c99e8e" />



## My AI Usage

### 1. AI Tools Used
- **Antigravity AI Coding Assistant** (powered by Gemini and Claude models across planning and execution turns). All raw, unedited AI session transcripts are preserved in `prompts/` (`session-01-hld-and-repo-setup.jsonl`, `session-02-sprint-0-1-2-tdd-and-ui.jsonl`).

### 2. How AI Was Leveraged
- **Architecture & Trade-off Analysis:** Brainstormed the 3-table PostgreSQL relational model, pessimistic row-level locking (`SELECT ... FOR UPDATE`) vs. optimistic locking, strict `events -> bookings` lock ordering, `Idempotency-Key` deduplication, and soft-delete auto-cancellation policies documented in [docs/decisions/](docs/decisions/).
- **Strict TDD Test Generation:** Generated failing Red integration tests first (including `Promise.all` concurrent seat contention, idempotency replay/conflict checks, deadlock-freedom tests, and React Testing Library UI workflows) before writing minimal production code.
- **Scaffolding & Refactoring:** Built MVC routes, Zod validation middleware, Drizzle services, and TicketFlow React + Tailwind glassmorphic pages in small cohesive commits with `Co-authored-by: Antigravity <antigravity@users.noreply.github.com>` trailers.

### 3. Reflection on Workflow Impact
- Pairing strict Red-Green-Refactor TDD with AI accelerated delivery while preventing over-engineering and bulk code dumps.
- Human review and real PostgreSQL concurrency/edge-case verification remained essential—catching subtle gaps such as inclusive end-of-day UTC bounds for search date filters, disabling booking buttons once an event has already started, and enforcing strict transaction lock ordering to eliminate deadlocks.
