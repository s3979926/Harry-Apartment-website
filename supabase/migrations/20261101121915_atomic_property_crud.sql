-- Review before applying: additive RPC plus a restrictive foreign-key change.
-- Existing property rows and IDs are not updated or deleted.
-- The FK replacement takes a table lock and rejects deletion of metadata while images exist.
alter table public.property_images
  drop constraint property_images_property_id_fkey,
  add constraint property_images_property_id_fkey
    foreign key (property_id) references public.property_metadata(id) on delete restrict;

-- Prevent authenticated clients from bypassing the atomic creation path.
revoke insert on public.properties, public.property_metadata from authenticated;
revoke delete on public.property_metadata from authenticated;
-- RLS does not protect TRUNCATE. Remove unnecessary default privileges explicitly.
revoke insert, update, delete, truncate, references, trigger on public.property_metadata, public.property_images, public.amenities, public.property_amenities from anon;
revoke truncate, references, trigger on public.property_metadata, public.property_images, public.amenities, public.property_amenities from authenticated;

create function public.create_property_with_metadata(
  p_name text, p_slug text, p_description text, p_location text,
  p_bedrooms integer, p_bathrooms integer
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text := pg_catalog.gen_random_uuid()::text;
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.administrators a where a.user_id = (select auth.uid())
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_name is null or pg_catalog.length(pg_catalog.btrim(p_name)) not between 1 and 200
     or p_location is null or pg_catalog.length(pg_catalog.btrim(p_location)) not between 1 and 300
     or p_description is null or pg_catalog.length(pg_catalog.btrim(p_description)) not between 1 and 10000
     or p_slug is null or pg_catalog.length(p_slug) > 150 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or p_bedrooms is null or p_bedrooms not between 0 and 100
     or p_bathrooms is null or p_bathrooms not between 0 and 100 then
    raise exception 'Invalid property values' using errcode = '22023';
  end if;
  insert into public.properties (id, slug, name, description, location, bedrooms, bathrooms, status, featured, features, image)
  values (v_id, p_slug, pg_catalog.btrim(p_name), pg_catalog.btrim(p_description), pg_catalog.btrim(p_location), p_bedrooms, p_bathrooms, 'draft', false, array[]::text[], '/property-placeholder.svg');
  insert into public.property_metadata (property_id) values (v_id);
  return v_id;
end;
$$;
revoke all on function public.create_property_with_metadata(text,text,text,text,integer,integer) from public, anon;
grant execute on function public.create_property_with_metadata(text,text,text,text,integer,integer) to authenticated;
