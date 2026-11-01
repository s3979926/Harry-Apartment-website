-- DRAFT: review and obtain approval before production application.
-- No existing property or image rows are deleted. Existing image positions must
-- be unique per property before applying; duplicate preflight is required.
alter table public.property_images add column deletion_requested_at timestamptz;
alter table public.property_images alter column position drop not null;
alter table public.property_images add constraint property_images_active_position
  check (deletion_requested_at is not null or position is not null);
alter table public.property_images add constraint property_images_position_unique
  unique (property_id, position) deferrable initially deferred;
revoke insert, update, delete on public.property_images from authenticated;

-- RLS must hide pending images even from direct anonymous Storage requests.
drop policy "Published property images are public" on public.property_images;
create policy "Published property images are public" on public.property_images
for select to anon, authenticated using (
  deletion_requested_at is null and exists (
    select 1 from public.property_metadata m join public.properties p on p.id=m.property_id
    where m.id=property_images.property_id and p.status='published'
  )
);
drop policy "Published property objects are readable" on storage.objects;
create policy "Published property objects are readable" on storage.objects
for select to anon, authenticated using (
  bucket_id='property-images' and exists (
    select 1 from public.property_images i join public.property_metadata m on m.id=i.property_id
    join public.properties p on p.id=m.property_id
    where i.storage_path=objects.name and i.deletion_requested_at is null and p.status='published'
  )
);
-- Administrators may remove a linked object only after deletion is pending.
-- Unlinked upload cleanup is performed by an operator with Dashboard privileges.
drop policy "Admins manage property objects" on storage.objects;
create policy "Admins read property objects" on storage.objects for select to authenticated using (
  bucket_id='property-images' and exists(select 1 from public.administrators a where a.user_id=(select auth.uid()))
);
create policy "Admins upload property objects" on storage.objects for insert to authenticated with check (
  bucket_id='property-images' and exists(select 1 from public.administrators a where a.user_id=(select auth.uid()))
);
create policy "Admins delete pending property objects" on storage.objects for delete to authenticated using (
  bucket_id='property-images' and exists(select 1 from public.administrators a where a.user_id=(select auth.uid()))
  and exists(select 1 from public.property_images i where i.storage_path=objects.name and i.deletion_requested_at is not null)
);

create function public.register_property_image(p_property_id uuid, p_storage_path text, p_alt_text text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_position integer; v_cover boolean;
begin
  if (select auth.uid()) is null or not exists (select 1 from public.administrators a where a.user_id=(select auth.uid())) then
    raise exception 'Not authorized' using errcode='42501';
  end if;
  perform 1 from public.property_metadata where id=p_property_id for update;
  if not found then raise exception 'Property not found' using errcode='22023'; end if;
  if p_storage_path is null or p_storage_path not like p_property_id::text || '/%'
     or length(p_storage_path)>500 or length(coalesce(p_alt_text,''))>200
     or not exists (select 1 from storage.objects where bucket_id='property-images' and name=p_storage_path) then
    raise exception 'Invalid image or storage object' using errcode='22023';
  end if;
  select coalesce(max(position),-1)+1, not coalesce(bool_or(is_cover),false)
    into v_position,v_cover from public.property_images where property_id=p_property_id and deletion_requested_at is null;
  insert into public.property_images(property_id,storage_path,position,is_cover,alt_text)
  values(p_property_id,p_storage_path,v_position,v_cover,coalesce(p_alt_text,'')) returning id into v_id;
  return v_id;
end $$;

create function public.set_property_image_order(p_property_id uuid, p_expected_ids uuid[], p_expected_cover uuid, p_image_ids uuid[], p_cover_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_count integer; v_distinct integer; v_current_ids uuid[]; v_current_cover uuid;
begin
  if (select auth.uid()) is null or not exists (select 1 from public.administrators a where a.user_id=(select auth.uid())) then
    raise exception 'Not authorized' using errcode='42501';
  end if;
  perform 1 from public.property_metadata where id=p_property_id for update;
  if not found then raise exception 'Property not found' using errcode='22023'; end if;
  if p_image_ids is null or array_position(p_image_ids,null) is not null then raise exception 'Invalid image list' using errcode='22023'; end if;
  select coalesce(array_agg(id order by position,id),array[]::uuid[]), (array_agg(id) filter (where is_cover))[1], count(*)
    into v_current_ids,v_current_cover,v_count from public.property_images where property_id=p_property_id and deletion_requested_at is null;
  if p_expected_ids is distinct from v_current_ids or p_expected_cover is distinct from v_current_cover then
    raise exception 'Images changed; reload and retry' using errcode='40001';
  end if;
  select count(distinct id) into v_distinct from unnest(p_image_ids) id;
  if cardinality(p_image_ids)<>v_count or v_distinct<>v_count
     or exists (select 1 from unnest(p_image_ids) id where not id=any(v_current_ids))
     or (v_count>0 and (p_cover_id is null or not p_cover_id=any(p_image_ids)))
     or (v_count=0 and p_cover_id is not null) then raise exception 'Invalid image list or cover' using errcode='22023'; end if;
  update public.property_images set is_cover=false where property_id=p_property_id and deletion_requested_at is null and is_cover;
  update public.property_images i set position=(o.ord-1)::integer,is_cover=(i.id=p_cover_id)
    from unnest(p_image_ids) with ordinality o(id,ord) where i.property_id=p_property_id and i.id=o.id and i.deletion_requested_at is null;
end $$;

create function public.request_property_image_deletion(p_property_id uuid,p_image_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare v_path text; v_pending timestamptz; v_cover boolean; v_next uuid;
begin
  if (select auth.uid()) is null or not exists (select 1 from public.administrators a where a.user_id=(select auth.uid())) then
    raise exception 'Not authorized' using errcode='42501'; end if;
  perform 1 from public.property_metadata where id=p_property_id for update;
  if not found then raise exception 'Property not found' using errcode='22023'; end if;
  select storage_path,deletion_requested_at,is_cover into v_path,v_pending,v_cover from public.property_images where id=p_image_id and property_id=p_property_id;
  if not found then raise exception 'Image not found' using errcode='22023'; end if;
  if v_pending is null then
    update public.property_images set deletion_requested_at=now(),position=null,is_cover=false where id=p_image_id;
    if v_cover then
      select id into v_next from public.property_images where property_id=p_property_id and deletion_requested_at is null order by position,id limit 1;
      if v_next is not null then update public.property_images set is_cover=true where id=v_next; end if;
    end if;
  end if;
  return v_path;
end $$;

create function public.finalize_property_image_deletion(p_property_id uuid,p_image_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_path text;
begin
  if (select auth.uid()) is null or not exists (select 1 from public.administrators a where a.user_id=(select auth.uid())) then
    raise exception 'Not authorized' using errcode='42501'; end if;
  perform 1 from public.property_metadata where id=p_property_id for update;
  if not found then raise exception 'Property not found' using errcode='22023'; end if;
  select storage_path into v_path from public.property_images where id=p_image_id and property_id=p_property_id and deletion_requested_at is not null;
  if not found then return; end if;
  if exists(select 1 from storage.objects where bucket_id='property-images' and name=v_path) then
    raise exception 'Storage object still exists' using errcode='55000'; end if;
  delete from public.property_images where id=p_image_id and property_id=p_property_id and deletion_requested_at is not null;
end $$;

revoke all on function public.register_property_image(uuid,text,text), public.set_property_image_order(uuid,uuid[],uuid,uuid[],uuid), public.request_property_image_deletion(uuid,uuid), public.finalize_property_image_deletion(uuid,uuid) from public,anon;
grant execute on function public.register_property_image(uuid,text,text), public.set_property_image_order(uuid,uuid[],uuid,uuid[],uuid), public.request_property_image_deletion(uuid,uuid), public.finalize_property_image_deletion(uuid,uuid) to authenticated;
