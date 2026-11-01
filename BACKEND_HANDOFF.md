# Harry Apartments: backend handoff

This document gives a future coding session the project context for planning or implementing a backend. Read the current `AGENTS.md` and inspect the code before making changes; this handoff is a snapshot, not a substitute for checking the repository.

## Project and current state

Harry Apartments is a hospitality website for furnished apartments and vacation rentals in Ho Chi Minh City. The current priority is the Phase 1 frontend and user experience. The stack is Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, and npm, intended to run locally and eventually deploy to Vercel.

The current application uses sample data in [`src/data/properties.ts`](./src/data/properties.ts). It has public pages, property details, a demonstration contact form, an admin login mockup, and a basic demo dashboard. The sample property model is currently flat and does not yet include all fields in the intended model. Property images are illustrative remote images, not real property photos. The contact form does not send messages, and admin pages do not provide authentication or secure management. Check the code for changes since this document was written.

The original brief explicitly deferred backend integrations. Do not start implementing or provisioning a backend just because this handoff exists; wait until the user requests that work. Do not deploy without the user's approval.

## Intended future backend

The user identified these potential integrations:

- Supabase PostgreSQL for property information.
- Supabase Auth for administrator authentication and server-side authorization.
- Supabase Storage for property images.
- Airbnb iCal or a third-party property management system for availability, through a replaceable provider abstraction.
- A real message delivery service for contact enquiries, once selected and configured.

These are future intentions, not existing integrations. Confirm requirements and the selected services before provisioning paid or externally hosted resources. No real credentials are needed for the current prototype.

Public visitors do not need accounts. Administrative routes and every mutation must eventually enforce authentication and authorization on the server. Client-side flags or local storage are not security controls. Never hardcode credentials or expose privileged keys in client code. Keep unfinished admin routes out of search indexing.

## Domain and data

The initial sample records are Grand Imperial Mansion, Grand Legacy, Sunrise Riverside, Vincom Dong Khoi Apartment, and The Tresor Apartment. Do not invent prices, availability, guest capacity, exact addresses, ratings, reviews, or other precise details that the user has not supplied. Preserve a distinction between draft and published properties; public reads should expose only published data.

The desired property model includes a stable ID and slug; name and descriptions; city, district, neighbourhood and optional public location description; bedrooms, bathrooms, beds, maximum guests and optional area; ordered images and a cover image; amenities; featured and publishing status; and optional external provider/listing identifiers. Treat values that are not known as missing rather than fabricated. Validate user input and maintain slug uniqueness when implementing persistence.

Separate domain types and repository/service interfaces from presentation and the current mock source. The public UI should be able to use mock data locally without service credentials until the user chooses to change that requirement. Plan a deliberate migration of sample records and images rather than assuming they represent verified listings.

## Availability and enquiries

Availability is currently not live. A future `AvailabilityProvider` can expose property-specific dates with `available`, `booked`, and `blocked` states; a mock provider should be clearly labelled. A real provider should account for time zones, sync timestamps, stale data, conflicts and minimum stays. Treat external iCal or property-management integrations as separate future work and verify their capabilities before committing to a design. Never present demonstration data as live availability or claim a reservation is confirmed.

An enquiry should identify the property and may include name, email, optional phone and message. The current form validates in the browser and explicitly says it sends nothing. A real implementation needs server-side validation and a selected delivery or storage destination; report failures honestly. Payment and booking processing were expressly excluded from Phase 1.

## Architecture guidance

For backend work, read the installed Vercel `create-a-backend` skill and the applicable focused Vercel skills. Read `.agents/skills/supabase-best-practices/SKILL.md` for Postgres work, and the relevant React, frontend or other project skills when their scope applies. Consult current official documentation and the installed Next.js documentation under `node_modules/next/dist/docs/` before implementation.

The Vercel skill recommends selecting architecture by workload. Next.js Route Handlers or server-side framework code are a natural starting point for request/response APIs in this existing application; durable workflows, queues, scheduled jobs, or separate services should be considered only if actual requirements warrant them. Supabase remains the user's stated future direction; do not silently substitute a different data provider. Review regions, connection pooling, secrets, service limits and deployment configuration when the integration is actually designed.

## Working locally and verification

On Windows, install dependencies with `npm.cmd install`, start with `npm.cmd run dev`, and open `http://localhost:3000`. Run `npm.cmd run lint` and `npm.cmd run build`. PowerShell may block the `npm.ps1` wrapper, so `npm.cmd` is appropriate. The current README contains the basic setup notes.

When backend work is authorized, add meaningful tests for authorization, validation and data access, including anonymous access and cross-user or unauthorized mutation attempts. Verify failure handling and retain a usable mock or documented local development path. Document required environment variable names without committing secrets. Never claim an integration is working until it has been tested.

## Vercel setup status

Vercel CLI 65.9.0 was installed during a prior session. The shared `https://mcp.vercel.com` endpoint was added to user-wide Codex configuration, but authentication was pending at the time. The plugin installer reported VS Code registration but failed its Codex installation. Verify current authentication and plugin availability rather than assuming these states remain unchanged. The project was not linked or deployed during that setup.

## Supabase MCP status

The user authorized a project-scoped Supabase MCP connection for project `fpgafabhquicldgwdxii`. The website now reads published demonstration properties from Supabase when its public URL and publishable key are configured. Migrations in `supabase/migrations/` create and seed the table, enable RLS, and deny anonymous and authenticated writes. Admin authentication and editing are not implemented. Verify the current connection and project state before future work, and do not store secrets in this file.
