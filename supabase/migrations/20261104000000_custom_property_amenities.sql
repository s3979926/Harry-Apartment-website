-- Prepared for review; do not apply until checked against the live schema.
-- Custom entries belong to one property metadata record and never rename
-- globally shared amenity records.
create table public.property_custom_amenities (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.property_metadata(id) on delete cascade,
  category text not null check (category in ('Essentials', 'Entertainment', 'Building facilities', 'Property features')),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 100)
);

create unique index property_custom_amenities_unique_name
  on public.property_custom_amenities (property_id, category, lower(name));

alter table public.property_custom_amenities enable row level security;
revoke all on public.property_custom_amenities from public, anon, authenticated;
grant select on public.property_custom_amenities to anon, authenticated;
grant insert, update, delete on public.property_custom_amenities to authenticated;

create policy "Published custom amenities are public"
  on public.property_custom_amenities for select to anon, authenticated
  using (exists (
    select 1 from public.property_metadata m
    join public.properties p on p.id = m.property_id
    where m.id = property_custom_amenities.property_id and p.status = 'published'
  ));

create policy "Administrators manage custom amenities"
  on public.property_custom_amenities for all to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));
