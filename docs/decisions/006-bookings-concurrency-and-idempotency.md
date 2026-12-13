# ADR 006: Booking Concurrency Control, Idempotency, and Soft-Delete Auto-Cancellation

## Status
Accepted

## Context
Sprints 3 and 4 introduce ticket reservations (`POST /api/events/:id/book`), seat replenishment (`POST /api/events/:id/add-seats`), user booking history (`GET /api/bookings/me`), user-initiated cancellations (`POST /api/bookings/:id/cancel`), and the corresponding TicketFlow frontend workflows (`BookingModal`, `MyBookingsPage`, and Admin `+ Seats`). Under concurrent traffic and client retries, the system must prevent seat overselling, lost updates, duplicate bookings, and transaction deadlocks.

## Decisions

1. **Pessimistic Row-Level Locking & Strict Lock Ordering (`events -> bookings`):**
   - `BookingService.bookTickets`, `BookingService.addSeats`, `BookingService.cancelBooking`, and `EventService.softDeleteEvent` execute inside short PostgreSQL transactions (`db.transaction`) using `SELECT ... FOR UPDATE`.
   - Every transaction that touches both tables acquires locks in strict order: `events` row first, then `bookings` row(s). This eliminates circular wait conditions and prevents PostgreSQL deadlocks when bookings, cancellations, seat additions, and soft-deletes execute concurrently.

2. **Idempotent Booking Requests via `Idempotency-Key`:**
   - `POST /api/events/:id/book` accepts an optional `Idempotency-Key` header (trimmed, 1..128 chars, `400` if malformed).
   - The `bookings` table enforces a composite unique index `bookings_user_idempotency_key_idx` on `(user_id, idempotency_key)` (allowing `NULL` when omitted, and isolating keys per user).
   - `bookTickets` checks for an existing booking by `(userId, idempotencyKey)` before and immediately after acquiring the `events` `FOR UPDATE` lock (handling simultaneous retries under PostgreSQL `READ COMMITTED`), and maps `23505` unique violations on conflicting concurrent event IDs to `409 Conflict`.
   - Replaying with matching `(eventId, tickets)` returns `200 OK` with `X-Idempotent-Replay: true` and the original `booking` without modifying `seats_available`. Reusing the same key with different `eventId` or `tickets` returns `409 Conflict`.
   - On the frontend, `BookingModal` generates one UUID `idempotencyKey` per modal session and reuses it across retries while disabling the submit button during in-flight requests.

3. **Cent-Precision Price Snapshotting:**
   - `bookTickets` computes `totalPrice` in integer cents (`Math.round(Number(event.ticketPrice) * 100) * tickets / 100`) and persists it to `bookings.total_price`. Subsequent admin edits to `events.ticket_price` never mutate historical bookings.

4. **Transactional Soft-Delete Auto-Cancellation:**
   - `EventService.softDeleteEvent` locks the active `events` row `FOR UPDATE`, sets `deleted_at`, and when `event.date_time > deletionTime`, marks all `confirmed` bookings for that event as `cancelled` inside the same transaction. Past events retain their historical `confirmed` booking statuses.
   - `GET /api/bookings/me` inner-joins `bookings` with `events` without filtering `deleted_at IS NULL`, preserving event metadata and exposing `event.deletedAt` to the UI.
