# Supabase schema review: custom property amenities

Reviewed 5 November 2026 against the configured live Supabase project using read-only schema, policy, grant, migration-history, and function inspection. The updated draft migration remains unapplied. No production records or schema were changed. No credentials or row-level customer data are included.

## 1. Verified live schema

The relevant live `public` tables have RLS enabled. Supabase reported these approximate table row counts: `properties` 11, `property_metadata` 11, `administrators` 1, `amenities` 21, and `property_amenities` 47. Counts are only structural context and are not used to identify records.

| Table | Relevant columns and types | Keys and constraints |
|---|---|---|
| `properties` | `id text`, `slug text`, `status text`; also name, location, bedroom/bathroom counts, description, features, image, featured, created_at | PK `id`; unique `slug`; status check `draft`/`published`; nonnegative bedroom and bathroom checks; published rows must have location (NOT VALID check) |
| `property_metadata` | `id uuid`, `property_id text`, `max_guests integer`, plus optional descriptive/location/specification fields | PK `id`; unique `property_id`; FK `property_id -> properties.id ON DELETE CASCADE`; positive max_guests; nonnegative beds/living_rooms/kitchens/balconies; positive size_sqm |
| `administrators` | `user_id uuid`, `created_at timestamptz` | PK `user_id`; FK to `auth.users.id ON DELETE CASCADE` |
| `amenities` | `id uuid`, `name text` | PK `id`; unique `name` |
| `property_amenities` | `id uuid`, `property_id uuid`, `amenity_id uuid` | PK `id`; unique `(property_id, amenity_id)`; FK `property_id -> property_metadata.id ON DELETE CASCADE`; FK `amenity_id -> amenities.id ON DELETE RESTRICT` |

The live schema also has `property_images`, which uses `property_id uuid -> property_metadata.id ON DELETE RESTRICT`; image positions have a deferrable unique constraint. That restrictive FK affects full property deletion and is discussed below.

The canonical property identifier is `properties.id` (`text`, currently used by the application as the property ID/slug route parameter). The metadata UUID is a separate internal identifier. Amenities association tables reference **`property_metadata.id`**, not `properties.id`.

## 2. Existing amenity relationships

`amenities` stores globally shared standard amenity names and UUIDs. `property_amenities` is the many-to-many join between a metadata UUID and a standard amenity UUID. The unique pair prevents duplicate standard assignments; deletion of an in-use standard amenity is restricted. Existing standard rows are shared across properties and should not be renamed or repurposed for property-specific text.

The repository's `amenityGroups` provides the standard amenity names and four editor categories. The custom validation module defines these custom category labels: `Essentials`, `Entertainment`, `Building facilities`, and `Property features`. Custom names are checked against the standard list (plus `Kitchen` and `Hair dryer`) and duplicates are rejected case-insensitively within the same category.

## 3. Relevant live RLS policies and grants

- `properties`: anon/authenticated SELECT only where `status = 'published'`; authenticated administrator ALL policy.
- `property_metadata`: anon/authenticated SELECT when its parent property is published; authenticated administrator ALL policy.
- `amenities`: public SELECT (`USING true`); authenticated administrator ALL policy.
- `property_amenities`: public SELECT only when the joined property is published; authenticated administrator ALL policy.
- `administrators`: authenticated users can SELECT their own membership only. There is no client-facing insert/update/delete policy. Membership checks compare `administrators.user_id` with `auth.uid()`.
- `property_images`: published reads also exclude deletion-requested images; authenticated administrator ALL policy.

Authenticated has direct DML grants on the standard amenity tables, gated by administrator RLS. `property_metadata` has SELECT and UPDATE grants, while direct INSERT and DELETE are revoked. These privilege details matter if implementing a function: RLS does not prevent an owner/security-definer function from bypassing policies, so the function must do its own explicit `auth.uid()` administrator check.

## 4. Repository migration comparison and updated draft review

The local foundational migration creates `property_metadata.id uuid`, while `property_metadata.property_id` is `text` and references `properties.id`. It also creates the standard amenity tables and the public/admin policies described above. The local atomic CRUD migration restricts direct metadata creation/deletion and adds the administrator-authorized `create_property_with_metadata` function. The local image-order migration adds secure image RPCs and replaces the image FK with `ON DELETE RESTRICT`. Live migration history contains the corresponding foundational and image/property migrations under slightly different version/name labels. It does **not** contain `20261104000000_custom_property_amenities`; this draft remains unapplied.

The updated draft is compatible with the actual column types and intended model:

- Both new tables reference `property_metadata.id` (UUID) with `ON DELETE CASCADE`. This is correct; neither should reference `properties.id`, which is text.
- Its category CHECK contains the four intended category labels and does not restrict the number of rows per category.
- Its case-insensitive unique index on `(property_id, category, lower(name))` permits multiple distinct amenities per category and prevents same-name duplicates in one category. The same phrase in different categories remains permitted, as the validator currently permits it.
- Its name trim/length checks match the validator's 1–100 character bound. Application validation also rejects standard amenity names; database enforcement of this reserved-name rule is absent, so RPC-side validation is required for the trusted save path.
- Custom amenity SELECT for anon/authenticated is scoped to published properties. A second authenticated SELECT policy lets administrators view draft selections. Draft data remains hidden from anon and non-admin authenticated users.
- Custom amenity direct DML is revoked. The RPC checks non-null `auth.uid()` against `administrators`; authenticated callers alone receive EXECUTE.
- Custom and revision rows cascade from metadata deletion. Existing standard amenities are not modified; the RPC only inserts missing names with `ON CONFLICT DO NOTHING` and changes property join rows.

The updated draft revokes all privileges on both new tables from PUBLIC, anon, and authenticated, then grants only SELECT where needed. It explicitly revokes function execution before granting it to authenticated. The new tables have no identity sequences. The revision is stored separately from metadata, so existing authenticated UPDATE rights on metadata cannot forge or reset it.

## 5. Final proposed schema (draft only)

Keep the draft's separate `public.property_custom_amenities` table with:

- UUID primary key generated by `gen_random_uuid()`;
- `property_id uuid NOT NULL` referencing `property_metadata(id) ON DELETE CASCADE`;
- checked category text with the exact four labels;
- trimmed nonempty name with maximum length 100;
- unique index `(property_id, category, lower(name))`;
- RLS enabled, published-parent SELECT policy, and administrator-only SELECT policy for private drafts. No direct DML grants or write policy are needed because writes go through the RPC.

Add `public.property_amenity_revisions(property_id uuid PRIMARY KEY REFERENCES property_metadata(id) ON DELETE CASCADE, revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0))`. RLS is enabled. Authenticated administrators may SELECT the revision, but no client role can INSERT/UPDATE/DELETE/TRUNCATE it. The function owner is the only application write path.

Retain the existing `amenities` and `property_amenities` tables unchanged. Keep custom records distinct from globally shared amenity records; category metadata on custom rows also avoids trying to infer category from their display name.

The RPC validates reserved names as well as the application validator. The unique index is the authoritative concurrency-safe duplicate guard. It uses `lower(name)`; define broader Unicode normalization consistently before applying if required.

## 6. Transactional save design

Current `saveAmenities` performs multiple client requests: upsert standard amenity names, select their IDs, read existing joins, insert additions, then delete removed standard joins. Failures can leave globally inserted standard names or a partially changed property selection. Its diff logic also has a stale-read race when two admins save the same property concurrently. Existing checks in the Next server action (`requireAdmin`) are useful, but the database must remain the final authorization boundary.

The draft implements one `SECURITY DEFINER` RPC for combined selections and leaves existing RPCs unchanged. It uses an empty `search_path`, schema-qualified objects, revokes execute from PUBLIC/anon/authenticated before granting to authenticated, and checks non-null `auth.uid()` plus administrator membership. It accepts canonical `properties.id text`, resolves metadata, and takes a metadata `FOR UPDATE` lock.

Within one Postgres transaction, the RPC validates both payloads, inserts missing allowed standard names without updating existing rows, reconciles standard join rows, replaces that property's custom rows, and increments its revision. Standard join deletion is limited to the current editor's standard list. Any exception rolls back all changes, including revision and newly inserted standard names.

The revision is a dedicated table, not a metadata column. The RPC lazily creates its row, locks it `FOR UPDATE`, and compares `p_expected_revision` before writes. Metadata and revision locks serialize concurrent saves; a stale revision returns SQLSTATE `40001`. The case-insensitive unique index catches duplicate custom names. Failed operations leave selections and revision intact. Administrators can read the integer revision but cannot directly change it. One RPC call gives the Save Amenities action one atomic success/failure boundary.

The existing `create_property_with_metadata` function is not an amenity-saving RPC and need not change. It and the image RPCs show the repository's established pattern: security definer, empty search path, explicit administrator check, and `42501` for unauthorized calls.

## 7. Security and deletion concerns

The public SELECT policy is scoped to published properties. The administrator SELECT policy supports private draft editing but does not grant writes. Custom DML is revoked. Revision writes have no client grant, so existing metadata UPDATE permissions cannot manipulate the version. Existing standard amenity DML permissions remain unchanged; the app should use the combined RPC for atomic saves.

The function fixes `search_path` to empty, qualifies objects, accepts no caller-supplied role identity, checks `auth.uid()` against the administrator allowlist, and is executable only by authenticated users. Keep its owner privileged and trusted. Custom/revision tables are not directly writable by anon or authenticated.

Custom rows cascade when `property_metadata` is deleted. `property_metadata` itself cascades from `properties`, but the live `property_images` FK is `ON DELETE RESTRICT`; therefore a parent property deletion can be blocked while image rows remain. This is an existing deletion constraint, not a defect in the custom amenity FK. Confirm the application's image/storage deletion workflow before claiming end-to-end property deletion is safe. Database cascades can remove metadata-linked rows, but PostgreSQL cascades do not remove corresponding objects in Supabase Storage.

The live administrator table exposes only self-membership reads and the administrator policies use the table as the authorization source. Do not accept an administrator ID or boolean from the client as proof of authority. Never call an RPC with a service-role credential from a browser.

## 8. Unresolved assumptions

1. Keep category labels synchronized between validation, form, and SQL constraints.
2. The current working-tree server action calls the combined RPC when a revision is available, and the edit page treats a missing initial revision as `0`; the new-property path probes for the migration before selecting that flow. This database review did not change those application files. They are uncommitted working-tree changes and should be reviewed/tested as part of the application implementation before release.
3. The SQL standard allowlist currently matches `src/lib/amenities.ts`; keep both synchronized.
4. Full property deletion may require removing image metadata and Storage objects first due to the live image FK and external object lifecycle. Both new tables cascade with metadata deletion.
5. Case folding uses PostgreSQL `lower(name)` while the app uses locale-aware lowercasing; unusual Unicode case mappings should be reviewed if needed.
6. Live migration history has version labels differing from local filenames. The custom amenities migration is absent from live history and remains unapplied.
