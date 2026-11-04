# Haristen Living: Codex handoff

Last reviewed: 2026-11-04. This document combines repository inspection with the conversation history. Treat statements about the live database and prior tests as reported history unless independently verified. Do not expose credentials in files, logs, or chat.

## Project and working practices

Haristen Living is a Ho Chi Minh City apartment accommodation website, previously branded Harry Apartments. The existing Vercel project and npm package retain the technical name `harry-apartment-website`. Do not create a replacement project or rename identifiers unnecessarily. The user wants to review changes locally and has repeatedly instructed not to deploy automatically.

The application uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 and CSS modules, Supabase Auth/Postgres/Storage, and Vercel. Follow [project instructions](../AGENTS.md) and the applicable skills under [project skills](../.agents/skills/). Read relevant local Next.js documentation before making Next.js changes. Preserve existing code, property records, IDs, slugs, and image objects; never use a hard reset to discard work.

The repository was clean when inspected before creating this handoff. Always check `git status --short` again: other work may be in progress. [README](../README.md) has useful setup information, but its statement that all photo and amenity management is unfinished is stale relative to the code and conversation.

## Local setup and configuration

- `npm.cmd install`, then `npm.cmd run dev`; the usual local URL is http://localhost:3000.
- Checks: `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd run build`. [next.config.mjs](../next.config.mjs) supports an isolated build directory through `NEXT_BUILD_DIR` when Windows locks `.next`; do not treat a lock as a code failure.
- [.env.example](../.env.example) lists `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Set local values in ignored `.env.local` and production values in the existing Vercel project. These two values are public by design; never put secret/service-role keys in browser code or `NEXT_PUBLIC_` variables. [.gitignore](../.gitignore) excludes environment files other than the empty example.
- [src/services/properties.ts](../src/services/properties.ts) uses the local sample dataset only if both public Supabase variables are missing; partial configuration and database errors are surfaced.

## Architecture and implemented features

- Public routes live under [src/app](../src/app/): homepage, `/properties`, `/properties/[slug]`, `/about`, `/contact`, `/policies`, and `/property-images/[id]`. Shared branding is in [layout.tsx](../src/app/layout.tsx), with public logo assets in [public](../public/). Contact details and shared policies live in [contact.ts](../src/lib/contact.ts) and [policies.ts](../src/lib/policies.ts).
- Public property reads use the anonymous Supabase client and filter `status = 'published'`. Property details include photos, highlights, specifications, standard amenities, shared policies and contact links. Unpublished listings must stay private, including image delivery.
- The contact form has a country calling-code selector and a property dropdown sourced from the published-property query. **It is still a demonstration:** submitting does not send or store any enquiry or phone number.
- Admin routes under [src/app/admin](../src/app/admin/) provide email/password login, logout, dashboard and property management. Multiple separately authenticated, allowlisted administrators have equal permissions. There is no invitation or administrator-management interface.
- Property creation, edit, delete, publish/unpublish, feature status, search and sorting are implemented. New properties use the existing atomic `create_property_with_metadata` RPC and begin as `draft` internally, displayed as “Unpublished.” Create stages photos in the browser before submission. Image upload, selection, reorder and deletion use existing Storage/RPC flows; see [image-order migration](../supabase/migrations/20261102000001_atomic_image_order.sql) and [README recovery notes](../README.md). Interrupted image deletion may require the administrator's Retry Cleanup action; there is no automatic cleanup job.
- Standard amenity groups are defined in [amenities.ts](../src/lib/amenities.ts). [amenities-action.ts](../src/app/admin/properties/%5Bid%5D/edit/amenities-action.ts) checks the administrator, validates standard names, and saves through multiple database requests. It is not an atomic combined standard/custom save. Public rendering currently classifies names against the predefined groups; Kitchen and Hair dryer are also added for public display.
- Conversation history reports prior disposable-property CRUD, publish/unpublish, and image tests. It also reports a user-performed non-admin test, but independent authenticated non-admin and second-administrator coverage was not consistently verified in this session. Do not claim any test passed without executing it or clearly identifying its historical source.

## Security and database model

[proxy.ts](../src/proxy.ts) refreshes sessions and guards `/admin/:path*`; [admin.ts](../src/lib/supabase/admin.ts) calls `getClaims()` and verifies membership in `public.administrators` for server operations. Authentication alone is not administrator authorization. Supabase RLS and grants must independently enforce access; do not rely solely on redirects or UI visibility. README describes manually creating individual Auth users and allowlist entries; disable public signup in the Supabase dashboard and verify its actual setting.

The original `properties.id` is text. `property_metadata` provides a UUID mapping via its `property_id` foreign key; images and amenity associations reference the metadata UUID. Standard names are shared in `amenities`, with property selections in `property_amenities`. The `property-images` bucket is private; access to published images is mediated by existing policies and application routes. Check live RLS, functions, grants and foreign keys before changing security-sensitive behavior.

## Migration inventory

Files in [supabase/migrations](../supabase/migrations/) are the source-controlled history, not proof of live database state:

1. `20261101000000_properties.sql`: initial properties.
2. `20261101000001_restrict_property_writes.sql`: property write restrictions.
3. `20261101104317_admin_property_foundation.sql`: metadata mapping, administrator allowlist, images, amenity tables, policies and Storage foundation.
4. `20261101121915_atomic_property_crud.sql`: administrator-authorized atomic creation and restrictive image-related deletion behavior.
5. `20261102000000_optional_property_details.sql`: optional property details and updated creation/publishing behavior.
6. `20261102000001_atomic_image_order.sql`: image ordering and deletion-recovery changes.
7. `20261102000002_property_created_at.sql`: nullable creation timestamp and default for new rows. Do not rerun or modify existing timestamps.
8. `20261104000000_custom_property_amenities.sql`: **unapplied draft**, prepared in this conversation; not reviewed against live schema or tested. It proposes a property-specific table, category and name constraints, RLS, and administrator policies. It does not yet provide the transactional combined amenity save required for the feature.

The user previously reported the earlier foundation, optional-details and image-order migrations applied, and later described sorting as complete. Verify the live migration ledger before assuming the exact production state. Do not reapply existing migrations or alter production records as a shortcut.

## Unfinished Custom Amenities (“Others”)

The user's current objective is a shared interface in **both** Add and Edit Property, with an Others checkbox under Essentials, Entertainment, Building Facilities and Property Features. It must support multiple property-specific names, adding, editing and removal, case-insensitive duplicate checking against standard amenities, useful validation, and saving alongside standard selections through the existing creation flow or Save Amenities button. Unchecking Others must not silently discard entries. The public property page must display the custom names under the correct category without exposing unpublished data.

Only [custom-amenities.ts](../src/lib/custom-amenities.ts) and the draft migration currently exist for this feature. The helper defines categories, a 100-character limit and validation; it is not wired to the UI or a server save operation. Neither creation nor edit persists custom entries, and the public page does not retrieve them. The draft migration has not been applied. Review it and design a secure transactional save with correct authorization, concurrency/failure behavior and preservation of existing standard selections before integration. Test with disposable properties, including failed creation and data isolation, without modifying existing properties.

## Supabase MCP status and next steps

The user configured the Supabase production-project MCP server for project `fpgafabhquicldgwdxii` and showed a browser screenshot stating authentication completed. In this conversation, `codex.cmd mcp list` showed the server enabled but authentication as `Unknown`. Tool search suggested names such as `mcp_supabase_list_tables`, but those functions were not actually exposed as callable tools in this session. A read-only live table listing therefore did **not** run, and database access is not confirmed. This is a session/tool-availability issue; it does not establish that the user's Supabase credentials are wrong.

Before continuing custom amenities, the user explicitly requested: discover Supabase tools, run a read-only list of public tables, and confirm success; make no schema or data changes until access is confirmed. Once access is verified, inspect the live schema, migration history, RLS, grants, existing data and relevant functions. Preserve all property records and use disposable records for tests. Review any new migration for compatibility and security and follow the user's current instructions before applying it. Do not deploy automatically.

Never store access tokens, passwords, database connection strings, or OAuth callback codes in this document. The existing migration snapshot files, if present under ignored `backups/`, are not necessarily restorable backups.
