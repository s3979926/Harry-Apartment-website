-- REVIEW ONLY: requires explicit approval before production application.
-- Does not update or delete existing property, image, or administrator rows.
-- NOT VALID preserves legacy published rows; new/updated published rows must
-- provide a public location. Validate legacy rows separately before VALIDATE.
alter table public.properties
  alter column location drop not null,
  alter column description drop not null,
  alter column bedrooms drop not null,
  alter column bathrooms drop not null;

alter table public.properties add constraint published_property_has_location
  check (status <> 'published' or nullif(btrim(location), '') is not null) not valid;

alter table public.property_metadata
  add column short_description text,
  add column property_type text,
  add column city text,
  add column district text,
  add column neighbourhood text,
  add column building_name text,
  add column beds integer check (beds >= 0),
  add column size_sqm numeric check (size_sqm > 0),
  add column floor_number integer,
  add column living_rooms integer check (living_rooms >= 0),
  add column kitchens integer check (kitchens >= 0),
  add column balconies integer check (balconies >= 0);

-- Precise addresses are intentionally absent: property_metadata is publicly
-- readable for published properties. They need separate access controls.
create or replace function public.create_property_with_metadata(
  p_name text, p_slug text, p_description text, p_location text,
  p_bedrooms integer, p_bathrooms integer
) returns text
language plpgsql security definer set search_path = ''
as $$
declare v_id text := pg_catalog.gen_random_uuid()::text;
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.administrators a where a.user_id = (select auth.uid())
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_name is null or pg_catalog.length(pg_catalog.btrim(p_name)) not between 1 and 200
     or p_slug is null or pg_catalog.length(p_slug) > 150 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or pg_catalog.length(p_location) > 300 or pg_catalog.length(p_description) > 10000
     or p_bedrooms not between 0 and 100 or p_bathrooms not between 0 and 100 then
    raise exception 'Invalid property values' using errcode = '22023';
  end if;
  insert into public.properties (id, slug, name, description, location, bedrooms, bathrooms, status, featured, features, image)
  values (v_id, p_slug, pg_catalog.btrim(p_name), nullif(pg_catalog.btrim(p_description), ''),
    nullif(pg_catalog.btrim(p_location), ''), p_bedrooms, p_bathrooms,
    'draft', false, array[]::text[], '/property-placeholder.svg');
  insert into public.property_metadata (property_id) values (v_id);
  return v_id;
end;
$$;
revoke all on function public.create_property_with_metadata(text,text,text,text,integer,integer) from public, anon;
grant execute on function public.create_property_with_metadata(text,text,text,text,integer,integer) to authenticated;
