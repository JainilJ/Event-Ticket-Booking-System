# High-Level Architecture

## Overview
The Event Ticket Booking System follows a decoupled client-server architecture with a RESTful backend API and a React Single-Page Application (SPA) frontend.

## Tech Stack
- **Backend:** Node.js, TypeScript, Express (standard MVC + Service layer)
- **Database & ORM:** PostgreSQL (via Docker Compose) with Drizzle ORM
- **Validation & Auth:** Zod, JWT, bcrypt
- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Testing:** Vitest, Supertest, React Testing Library

## Backend Layered MVC Structure
- `routes/`: Maps HTTP endpoints to middleware and controllers.
- `middleware/`: Handles JWT authentication, Admin RBAC guards, request schema validation, and centralized error handling.
- `controllers/`: Thin HTTP layer responsible for extracting request parameters and formatting HTTP responses.
- `services/`: Contains core business logic and invariants (booking validation, seat concurrency control, cancellation rules, event lifecycle).
- `db/`: Drizzle ORM schema definitions (models), migrations, and seed scripts.

## Core Data Model
- `users`: Stores registered users (`user` or `admin` role) with hashed passwords.
- `events`: Stores event metadata, unique `event_code`, `ticket_price`, `seats_available`, `date_time` (UTC), and `deleted_at` for soft deletion.
- `bookings`: Stores user bookings with ticket count, snapshotted `total_price`, `booked_at` (UTC), `status` (`confirmed` or `cancelled`), and nullable `idempotency_key` with a composite unique index on `(user_id, idempotency_key)`.

## Architecture Decision Records (ADRs)
- [001 - Database and ORM Selection](decisions/001-database-selection.md)
- [002 - Concurrency Control for Ticket Bookings](decisions/002-concurrency-control.md)
- [003 - Event Soft-Delete and Booking Cancellation Policy](decisions/003-event-soft-delete-policy.md)
- [004 - Authentication Architecture and TicketFlow UI Design System](decisions/004-authentication-and-ui-design-system.md)
- [005 - Events API Design, Deterministic Clock Injection, and Soft-Delete Staging](decisions/005-events-api-and-filtering.md)
- [006 - Booking Concurrency Control, Idempotency, and Soft-Delete Auto-Cancellation](decisions/006-bookings-concurrency-and-idempotency.md)
