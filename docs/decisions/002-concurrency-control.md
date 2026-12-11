# ADR 002: Concurrency Control for Ticket Bookings

## Status
Accepted

## Context
Multiple users may attempt to book tickets for the same popular event simultaneously, or submit duplicate concurrent cancellation requests for the same booking. Without proper locking, race conditions can cause seat overselling or duplicate seat restoration.

## Decision
Use **pessimistic row-level locking (`SELECT ... FOR UPDATE`)** inside short PostgreSQL transactions for ticket booking and cancellation flows, maintaining a consistent lock acquisition order (`events` before `bookings`) to prevent deadlocks.

## Tradeoffs Considered
- **Optimistic Locking (Rejected for bookings):** Under high contention on a single event row, optimistic version checks cause high conflict rates and retry storms even when plenty of seats remain available.
- **Pessimistic Locking (Selected):** Serializes concurrent writes only on the contested event row for the brief duration of the DB transaction (no external network calls inside the transaction), guaranteeing zero overselling and clear domain error reporting.
