'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { amenityGroups } from '@/lib/amenities';
import { validateCustomAmenities, type CustomAmenity } from '@/lib/custom-amenities';

export async function loadAmenitySnapshot(propertyId: string) {
  const supabase = await requireAdmin();
  const { data: metadata, error } = await supabase.from('property_metadata').select('id,property_amenities(amenities(name)),property_custom_amenities(category,name)').eq('property_id', propertyId).maybeSingle();
  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST200' || error.code === 'PGRST205') return { error: 'Custom amenities are unavailable until the database migration is applied.', migrationMissing: true };
    return { error: 'Unable to load custom amenities. Retry before editing.' };
  }
  if (!metadata) return { error: 'Could not load amenities.' };
  const selected = metadata.property_amenities.flatMap(row => {
    const amenity = row.amenities as unknown as { name: string } | null;
    return amenity ? [amenity.name] : [];
  });
  const checked = validateCustomAmenities(metadata.property_custom_amenities ?? []);
  if (checked.error) return { error: 'Existing custom amenities could not be loaded safely.' };
  return { selected, custom: checked.items };
}

export async function saveCombinedAmenities(propertyId: string, names: string[], custom: CustomAmenity[], original: CustomAmenity[]) {
  const supabase = await requireAdmin();
  const checked = validateCustomAmenities(custom);
  const previous = validateCustomAmenities(original);
  if (checked.error || previous.error) return { error: checked.error || previous.error || 'Invalid amenity selection.' };
  try {
    const {data: metadata,error: metadataError}=await supabase.from('property_metadata').select('id').eq('property_id',propertyId).maybeSingle();
    if(metadataError || !metadata) return {error:'Could not load property amenities.'};
    const {data: rows,error: readError}=await supabase.from('property_custom_amenities').select('id,category,name').eq('property_id',metadata.id);
    if(readError) return {error:'Could not load custom amenities. Your changes remain in the form.'};
    const key=(item:CustomAmenity)=>item.category+'\u0000'+item.name.toLocaleLowerCase('en-US');
    const current=new Map((rows ?? []).map(row=>[key(row as CustomAmenity),row]));
    const desired=new Set(checked.items.map(key)), old=new Set(previous.items.map(key));
    const additions=checked.items.filter(item=>!current.has(key(item))).map(item=>({...item,property_id:metadata.id}));
    if(additions.length){const {error}=await supabase.from('property_custom_amenities').insert(additions);if(error)return {error:'Could not add custom amenities. Refresh and retry.'};}
    const removals=[...current.entries()].filter(([k])=>old.has(k)&&!desired.has(k)).map(([,row])=>row.id);
    if(removals.length){const {error}=await supabase.from('property_custom_amenities').delete().eq('property_id',metadata.id).in('id',removals);if(error)return {error:'Some custom amenities may have been saved. Refresh before retrying.'};}
    const standard=await saveAmenities(propertyId,names);
    if(standard.error)return {error:'Custom amenities may have been saved, but standard amenities could not be saved. Refresh and retry.'};
    revalidatePath('/properties/[slug]', 'page');
    revalidatePath(`/admin/properties/${propertyId}/edit`);
    return { success: 'Amenities saved.', custom: checked.items };
  } catch {
    return { error: 'The save could not be confirmed. Refresh amenities before retrying.' };
  }
}

export async function saveAmenities(propertyId: string, names: string[]) {
  const supabase = await requireAdmin();
  const allowed = new Set(Object.values(amenityGroups).flat());
  if (!Array.isArray(names) || names.some(name => typeof name !== 'string' || !allowed.has(name))) return { error: 'Invalid amenity selection.' };
  const selected = [...new Set(names)];
  const { data: metadata, error: metadataError } = await supabase.from('property_metadata').select('id,properties(slug)').eq('property_id', propertyId).maybeSingle();
  if (metadataError || !metadata) return { error: 'Property not found.' };
  if (selected.length) {
    const { error } = await supabase.from('amenities').upsert(selected.map(name => ({ name })), { onConflict: 'name', ignoreDuplicates: true });
    if (error) return { error: 'Could not save amenities.' };
  }
  const { data: amenities, error: listError } = selected.length
    ? await supabase.from('amenities').select('id,name').in('name', selected)
    : { data: [], error: null };
  if (listError || amenities.length !== selected.length) return { error: 'Could not load amenities.' };
  const { data: old, error: oldError } = await supabase.from('property_amenities').select('id,amenity_id,amenities(name)').eq('property_id', metadata.id);
  if (oldError) return { error: 'Could not load existing selections.' };
  const wanted = new Set(amenities.map(item => item.id));
  const existing = new Set(old.map(item => item.amenity_id));
  const additions = amenities.filter(item => !existing.has(item.id)).map(item => ({ property_id: metadata.id, amenity_id: item.id }));
  if (additions.length) {
    const { error } = await supabase.from('property_amenities').upsert(additions, { onConflict: 'property_id,amenity_id', ignoreDuplicates: true });
    if (error) return { error: 'Could not save selections. Please reload and try again.' };
  }
  const removals = old.filter(item => {
    const related = item.amenities as unknown as { name: string } | null;
    return related && allowed.has(related.name) && !wanted.has(item.amenity_id);
  }).map(item => item.id);
  if (removals.length) {
    const { error } = await supabase.from('property_amenities').delete().eq('property_id', metadata.id).in('id', removals);
    if (error) return { error: 'Some selections may have changed. Reload and try again.' };
  }
  revalidatePath('/properties');
  revalidatePath('/properties/[slug]', 'page');
  revalidatePath(`/admin/properties/${propertyId}/edit`);
  return { success: 'Amenities saved.' };
}
