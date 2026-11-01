-- Additive foundation: preserve the existing property IDs, URLs and data.
-- Apply only after reviewing against the target database and testing locally.
create table public.property_metadata (
  id uuid primary key default gen_random_uuid(),
  property_id text not null unique references public.properties(id) on delete cascade,
  max_guests integer check (max_guests > 0)
);
insert into public.property_metadata (property_id) select id from public.properties;
alter table public.property_metadata enable row level security;
grant select on public.property_metadata to anon, authenticated;
create policy "Published property metadata is public" on public.property_metadata for select to anon, authenticated
  using (exists (select 1 from public.properties p where p.id = property_id and p.status = 'published'));

create table public.administrators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.administrators enable row level security;
revoke all on public.administrators from anon, authenticated;
grant select on public.administrators to authenticated;
create policy "Administrators can read their own membership" on public.administrators
  for select to authenticated using (user_id = (select auth.uid()));

create table public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.property_metadata(id) on delete cascade,
  storage_path text not null unique,
  position integer not null default 0 check (position >= 0),
  is_cover boolean not null default false,
  alt_text text not null default ''
);
create index property_images_property_position_idx on public.property_images(property_id, position);
create unique index property_images_one_cover_idx on public.property_images(property_id) where is_cover;

create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);
create table public.property_amenities (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.property_metadata(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete restrict,
  unique(property_id, amenity_id)
);
create index property_amenities_amenity_idx on public.property_amenities(amenity_id);
alter table public.property_images enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;

grant select on public.property_images, public.amenities, public.property_amenities to anon, authenticated;
create policy "Published property images are public" on public.property_images for select to anon, authenticated
  using (exists (select 1 from public.property_metadata m join public.properties p on p.id = m.property_id where m.id = property_images.property_id and p.status = 'published'));
create policy "Amenities are public" on public.amenities for select to anon, authenticated using (true);
create policy "Published property amenities are public" on public.property_amenities for select to anon, authenticated
  using (exists (select 1 from public.property_metadata m join public.properties p on p.id = m.property_id where m.id = property_amenities.property_id and p.status = 'published'));

-- Every write is restricted to explicitly listed users. No client can edit the allowlist.
grant select, insert, update, delete on public.properties, public.property_metadata, public.property_images, public.amenities, public.property_amenities to authenticated;
create policy "Admins manage properties" on public.properties for all to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));
create policy "Admins manage images" on public.property_images for all to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));
create policy "Admins manage property metadata" on public.property_metadata for all to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));
create policy "Admins manage amenities" on public.amenities for all to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));
create policy "Admins manage property amenities" on public.property_amenities for all to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));

-- Private bucket: public reads require an image linked to a published property.
insert into storage.buckets (id, name, public) values ('property-images', 'property-images', false);
create policy "Published property objects are readable" on storage.objects for select to anon, authenticated
  using (bucket_id = 'property-images' and exists (select 1 from public.property_images i join public.property_metadata m on m.id = i.property_id join public.properties p on p.id = m.property_id where i.storage_path = storage.objects.name and p.status = 'published'));
create policy "Admins manage property objects" on storage.objects for all to authenticated
  using (bucket_id = 'property-images' and exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (bucket_id = 'property-images' and exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));
