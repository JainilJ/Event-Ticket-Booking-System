# ADR 005: Events API Design, Deterministic Clock Injection, and Soft-Delete Staging

## Status
Accepted

## Context
Sprint 2 introduces event management (`POST /api/events`, `GET /api/events`, `GET /api/events/search`, `PUT /api/events/:id`, `DELETE /api/events/:id`) and the protected `/events` and `/admin` frontend pages before the `bookings` table is added in Sprint 3.

## Decisions
1. **Injectable Clock for Time-Sensitive Rules:**
   - `EventService` accepts an injectable `Clock` (`() => Date`) wired through `createApp({ now })`. Past-date rejection on create/update and upcoming-event filtering (`date_time > now`) are verified deterministically without flaky wall-clock timing.
2. **Strict Input, Query, and Identifier Validation:**
   - `eventCode` values are trimmed and uppercased before persistence and uniqueness checks, with PostgreSQL `23505` collisions mapped cleanly to `409 Conflict`.
   - `validateQuery` and `validateUuidParam` middleware reject malformed search queries, inverted price/date ranges, and invalid UUID path parameters with `400 Bad Request` before reaching PostgreSQL.
3. **Staged Soft-Delete Semantics:**
   - In Sprint 2, `DELETE /api/events/:id` sets `deleted_at` and immediately hides the event from public listings, search, updates, and subsequent deletes (`404 Not Found`), while preserving global `event_code` uniqueness per ADR 003.
   - Transactional auto-cancellation of upcoming confirmed bookings during event soft-delete will be added in Sprint 3 once the `bookings` table and booking lifecycle are introduced.
