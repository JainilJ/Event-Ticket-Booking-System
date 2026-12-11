# ADR 001: Database and ORM Selection

## Status
Accepted

## Context
The system manages strongly structured relational entities (`users`, `events`, `bookings`) with strict uniqueness constraints (`email`, `event_code`), structured multi-field filtering, and ACID transactional requirements for seat inventory updates.

## Decision
1. **Single Relational Database (PostgreSQL):** Use PostgreSQL exclusively rather than a polyglot SQL + NoSQL setup.
2. **Drizzle ORM:** Use Drizzle ORM over heavier ORM abstractions.

## Rationale
- **ACID Transactions & Integrity:** Booking and cancelling tickets require atomic updates across `events` and `bookings`. A single relational database avoids distributed consistency issues.
- **YAGNI:** All domain entities have fixed, well-defined schemas. If unstructured metadata is ever required in the future, PostgreSQL natively supports `JSONB` within the same transactional boundary.
- **Drizzle ORM:** Provides a lightweight bundle and SQL-first query control (including native row-level locking primitives) without heavy runtime abstraction overhead.
