'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { amenityGroups } from '@/lib/amenities';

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
