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
-- All custom writes go through the administrator-checked RPC below.
revoke insert, update, delete, truncate, references, trigger on public.property_custom_amenities from public, anon, authenticated;

create policy "Published custom amenities are public"
  on public.property_custom_amenities for select to anon, authenticated
  using (exists (
    select 1 from public.property_metadata m
    join public.properties p on p.id = m.property_id
    where m.id = property_custom_amenities.property_id and p.status = 'published'
  ));

create policy "Administrators read custom amenities"
  on public.property_custom_amenities for select to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));

-- Keep revisions outside property_metadata: authenticated administrators have
-- legitimate direct UPDATE access to metadata and must not be able to forge a
-- submitted amenity revision. Rows are initialized lazily by the save RPC.
create table public.property_amenity_revisions (
  property_id uuid primary key references public.property_metadata(id) on delete cascade,
  revision integer not null default 0 check (revision >= 0)
);
alter table public.property_amenity_revisions enable row level security;
revoke all on public.property_amenity_revisions from public, anon, authenticated;
grant select on public.property_amenity_revisions to authenticated;
create policy "Administrators read amenity revisions"
  on public.property_amenity_revisions for select to authenticated
  using (exists (select 1 from public.administrators a where a.user_id = (select auth.uid())));

create function public.save_property_amenities(
  p_property_id text, p_expected_revision integer, p_standard text[], p_custom jsonb
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_metadata_id uuid;
  v_revision integer;
  v_item jsonb;
  v_name text;
  v_category text;
  v_allowed constant text[] := array[
    'Wi-Fi','Air conditioning','Heating','Washing machine','Dryer','Iron',
    'Smart TV','Netflix','Streaming services','Swimming pool','Gym','Sauna',
    'Elevator','Parking','Security','Balcony','City view','River view',
    'Workspace','Bathtub','Outdoor seating'
  ];
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.administrators a where a.user_id = (select auth.uid())
  ) then raise exception 'Not authorized' using errcode = '42501'; end if;

  select m.id into v_metadata_id
    from public.property_metadata m where m.property_id = p_property_id for update;
  if not found then raise exception 'Property not found' using errcode = 'P0002'; end if;
  insert into public.property_amenity_revisions(property_id)
    values (v_metadata_id) on conflict (property_id) do nothing;
  select r.revision into v_revision
    from public.property_amenity_revisions r where r.property_id = v_metadata_id for update;
  if p_expected_revision is null or v_revision <> p_expected_revision then
    raise exception 'Amenity selections changed. Reload and try again.' using errcode = '40001';
  end if;
  if p_standard is null or exists (select 1 from pg_catalog.unnest(p_standard) n where n is null or not (n = any(v_allowed)))
    or p_custom is null or pg_catalog.jsonb_typeof(p_custom) <> 'array' then
    raise exception 'Invalid amenities' using errcode = '22023';
  end if;
  for v_item in select value from pg_catalog.jsonb_array_elements(p_custom) loop
    if pg_catalog.jsonb_typeof(v_item) <> 'object'
      or pg_catalog.jsonb_typeof(v_item->'name') <> 'string'
      or pg_catalog.jsonb_typeof(v_item->'category') <> 'string' then
      raise exception 'Invalid custom amenity' using errcode = '22023';
    end if;
    v_name := v_item->>'name';
    v_category := v_item->>'category';
    if v_name <> pg_catalog.btrim(v_name) or pg_catalog.char_length(v_name) not between 1 and 100
      or v_category not in ('Essentials','Entertainment','Building facilities','Property features')
      or pg_catalog.lower(v_name) in (select pg_catalog.lower(n) from pg_catalog.unnest(v_allowed || array['Kitchen','Hair dryer']) n)
    then raise exception 'Invalid custom amenity' using errcode = '22023'; end if;
  end loop;

  insert into public.amenities(name) select distinct n from pg_catalog.unnest(p_standard) n
    on conflict (name) do nothing;
  delete from public.property_amenities pa using public.amenities a
    where pa.property_id = v_metadata_id and pa.amenity_id = a.id
      and a.name = any(v_allowed) and not (a.name = any(p_standard));
  insert into public.property_amenities(property_id, amenity_id)
    select v_metadata_id, a.id from public.amenities a where a.name = any(p_standard)
    on conflict (property_id, amenity_id) do nothing;
  delete from public.property_custom_amenities where property_id = v_metadata_id;
  insert into public.property_custom_amenities(property_id, category, name)
    select v_metadata_id, x->>'category', x->>'name' from pg_catalog.jsonb_array_elements(p_custom) x;
  update public.property_amenity_revisions set revision = revision + 1
    where property_id = v_metadata_id returning revision into v_revision;
  return v_revision;
end;
$$;
revoke all on function public.save_property_amenities(text, integer, text[], jsonb) from public, anon, authenticated;
grant execute on function public.save_property_amenities(text, integer, text[], jsonb) to authenticated;
