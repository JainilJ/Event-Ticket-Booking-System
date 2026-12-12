# ADR 004: Authentication Architecture and TicketFlow UI Design System

## Status
Accepted

## Context
Sprint 1 introduces full-stack user registration, login, role-based access control (RBAC), admin provisioning, and the TicketFlow glassmorphic landing and authentication frontend.

## Decisions
1. **Stateless JWT Bearer Authentication with DB-Backed Session Verification:**
   - Passwords are hashed with `bcryptjs` (cost factor 10), enforcing an explicit 8 to 72 character password range so inputs never silently truncate under bcrypt's 72-byte ceiling.
   - Public registration (`POST /api/auth/register`) always assigns `role: 'user'` regardless of client-supplied payload fields, trims/lowercases email inputs, and handles PostgreSQL `23505` unique constraint collisions cleanly as `409 Conflict`.
   - Login (`POST /api/auth/login`) returns uniform `401 Unauthorized` responses (`Invalid email or password`) for both missing emails and incorrect passwords to prevent account enumeration.
   - Protected routes use `createAuthenticateMiddleware` + `requireAdmin`, and `GET /api/auth/me` verifies that the authenticated user still exists in PostgreSQL before returning the public profile.
   - Initial Admin accounts are provisioned exclusively via an idempotent CLI seed script (`backend/src/db/seed.ts` / `npm run db:seed`), never via public registration.

2. **TicketFlow Glassmorphic UI Design System:**
   - Standardize on the locked 5-color palette: Cerulean (`#227C9D`), Light Sea Green (`#17C3B2`), Apricot Cream (`#FFCB77`), Floral White (`#FEF9EF`), and Grapefruit Pink (`#FE6D73`), paired with `Plus Jakarta Sans` and frosted `backdrop-blur` glass surfaces over ambient radial gradients.
   - The home landing page opens in a centered full-viewport hero and smoothly transitions on scroll (or exploration cue click) into a split two-column layout showcasing featured events, live notification chips, category filtering, value highlights, and role-aware navigation.
   - Authentication (`AuthPage`) supports email/password Sign In and Create Account tabs without third-party OAuth providers, with password visibility toggling, client-side pre-validation, and `Remember me` (`localStorage` vs `sessionStorage`) token persistence.
