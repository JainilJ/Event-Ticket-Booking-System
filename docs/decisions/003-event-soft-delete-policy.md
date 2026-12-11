# ADR 003: Event Soft-Delete and Booking Cancellation Policy

## Status
Accepted

## Context
An administrator may need to cancel/delete an event even after users have already booked tickets for it. Hard-deleting the event via `ON DELETE CASCADE` would destroy users' booking history, while blocking deletion via `ON DELETE RESTRICT` would prevent legitimate event cancellations.

## Decision
Implement **soft deletion** on `events` via a nullable `deleted_at` timestamp:
- Deleting an event sets `deleted_at` and automatically marks all `confirmed` bookings for **upcoming** events as `cancelled` within the same transaction.
- Soft-deleted events are excluded from public listings, search, updates, and new bookings (`404 Not Found`), while remaining visible in historical `GET /api/bookings/me` responses.
- Global uniqueness on `event_code` is preserved to keep historical records unambiguous.
