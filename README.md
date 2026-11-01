# Harry Apartments

Harry Apartments uses Next.js App Router and Supabase. Public property pages read published records from Supabase when configured; otherwise they use the local sample data in `src/data/properties.ts`.

## Local development on Windows

Install Node.js, then run `npm.cmd install` and `npm.cmd run dev`. Visit http://localhost:3000. Use `npm.cmd run lint` and `npm.cmd run build` for checks. To connect Supabase, copy `.env.example` to `.env.local` and set the project URL and publishable key from Supabase. Restart the dev server after changing environment variables. Without both values the local demo source is used; partial configuration or database errors are reported rather than silently hidden.

## Deployment

The existing Vercel project is `harry-apartment-website`. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the relevant Vercel environments. These values are intended for browser use; never put a secret or service-role key in a `NEXT_PUBLIC_` variable. Do not create a second project for this repository.

Some existing images are illustrative. The database permits public reads of published listings. The dashboard supports property creation, editing, deletion, and publishing; photo and amenity management, availability, and enquiries remain unfinished.

## Administrator setup

Each administrator needs a separate Supabase Auth account and an entry in the existing `public.administrators` allowlist. All allowlisted administrators have equal property-management permissions. There is no public registration page or administrator invitation interface.

1. In the Supabase Dashboard, select the Harry Apartments project. Under Authentication settings, disable public sign-ups.
2. Go to **Authentication → Users** and create the administrator with their own email and a strong password. Confirm the account as appropriate in the Dashboard. Share credentials through a secure channel, never in source code or this document.
3. Copy that user's **Auth user ID (UUID)** from the Users screen. Check that it belongs to the intended person.
4. In the Dashboard's SQL Editor, use an administrative database session to insert that UUID into the allowlist:

```sql
insert into public.administrators (user_id) values ('REPLACE-WITH-AUTH-USER-UUID');
```

5. The administrator can sign in at `/admin/login` with their own email and password. Repeat these steps for another administrator. An authenticated account without an allowlist entry is not an administrator.

To revoke dashboard and database management access, remove only that person's UUID from the allowlist in the SQL Editor:

```sql
delete from public.administrators where user_id = 'REPLACE-WITH-AUTH-USER-UUID';
```

Check the UUID carefully before executing the statement. Remove or disable the Auth account separately if the person should no longer be able to sign in at all. Do not insert passwords or API keys in SQL or commit them to this repository.

## Photo deletion recovery (after the image-management migration is approved and applied)

Photo deletion first records a pending state, hides the photo from public galleries, then removes its file through Supabase Storage. Only after the file is gone does the application remove the pending metadata. If a request fails or a browser closes, reopen the property editor and choose **Retry cleanup** for the pending photo. Pending photos also prevent property deletion until cleanup succeeds. There is no automatic background cleanup job; an administrator must retry interrupted deletions.

An interrupted upload may leave a Storage object without a database record. Periodically inspect candidates with this read-only query in Supabase SQL Editor:

```sql
select o.name, o.created_at
from storage.objects o
where o.bucket_id = 'property-images'
  and o.created_at < now() - interval '24 hours'
  and not exists (select 1 from public.property_images i where i.storage_path = o.name);
```

Before removing a candidate, verify that no upload or registration is still in progress and that no image record references it. Use the Supabase Dashboard's Storage interface or the official Storage API to remove confirmed orphan files; never write directly to Supabase's storage tables. Keep the file when its ownership or status is uncertain.

### Migration recovery

Before applying the image-order migration, save the current schema, constraints, policies, indexes, and grants in `backups/image-order-pre-migration-snapshot.txt`. This is a schema and policy reference, not a PostgreSQL backup or a copy of Storage objects. The SQL migration should run in a transaction: if it fails, check the migration history and verify whether any changes committed before retrying. Do not assume a failed or timed-out response proves the transaction rolled back.

To revert a successfully applied image-order migration, first stop image writes and deploy a compatible application version. Retry or reconcile all pending deletions using the Storage API and confirm no `deletion_requested_at` values or NULL positions remain. Review a separate rollback migration against the saved snapshot: restore the former image and Storage policies and authenticated grants, remove the new RPC functions and position constraints, restore `position NOT NULL`, and only then remove the pending-deletion column. Test the rollback in a separate database and obtain approval before applying it. Never delete Storage objects as part of a schema rollback. Re-enable writes only after verifying policies, grants, existing images and property pages.
