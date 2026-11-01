# Harry Apartments

Phase 1 frontend prototype built with Next.js App Router. Public property pages read published demo records from Supabase when configured; otherwise they use the local sample data in `src/data/properties.ts`.

## Local development on Windows

Install Node.js, then run `npm.cmd install` and `npm.cmd run dev`. Visit http://localhost:3000. Use `npm.cmd run lint` and `npm.cmd run build` for checks. To connect Supabase, copy `.env.example` to `.env.local` and set the project URL and publishable key from Supabase. Restart the dev server after changing environment variables. Without both values the local demo source is used; partial configuration or database errors are reported rather than silently hidden.

## Deployment

Import the repository into Vercel and use its default Next.js settings. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the relevant Vercel environments to enable database reads. Do not deploy the prototype as a live booking service.

Images are illustrative remote Unsplash images and must be replaced with actual property photos. The existing database seeds demonstration records and permits public reads of published listings. The new admin authentication code requires the separately reviewed migration and account setup below; property editing, image management, availability, and enquiries remain unfinished.

## Administrator setup (pending migration approval)

The local login implementation requires the reviewed `supabase/admin_foundation.draft.sql` schema to be applied first. It does not offer registration. Disable public sign-ups in Supabase Auth settings, then create the administrator manually in the Supabase Dashboard using an email and a new strong password. After the migration has been applied, authorize only the intended account by inserting its exact Auth user UUID in `public.administrators` using the Supabase SQL Editor with an administrative database session:

```sql
insert into public.administrators (user_id) values ('REPLACE-WITH-AUTH-USER-UUID');
```

Do not insert passwords or API keys in SQL or commit them to this repository. The login rejects authenticated users who are not in this allowlist. The admin dashboard is still a demonstration and property editing and image management are not implemented. Validate access and RLS after the migration and account setup before relying on the feature.
