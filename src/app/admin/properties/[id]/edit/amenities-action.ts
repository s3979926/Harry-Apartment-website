'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { amenityGroups } from '@/lib/amenities';
import { validateCustomAmenities, type CustomAmenity } from '@/lib/custom-amenities';

export async function loadAmenitySnapshot(propertyId: string) {
  const supabase = await requireAdmin();
  const { data: metadata, error } = await supabase.from('property_metadata').select('id,property_amenities(amenities(name))').eq('property_id', propertyId).maybeSingle();
  if (error || !metadata) return { error: 'Could not load amenities.' };
  const [custom, revision] = await Promise.all([
    supabase.from('property_custom_amenities').select('category,name').eq('property_id', metadata.id),
    supabase.from('property_amenity_revisions').select('revision').eq('property_id', metadata.id).maybeSingle(),
  ]);
  if (custom.error || revision.error) {
    const errors = [custom.error, revision.error].filter(Boolean);
    if (errors.every(item => item?.code === '42P01' || item?.code === 'PGRST205')) return { error: 'Custom amenities are unavailable until the database migration is applied.', migrationMissing: true };
    return { error: 'Unable to load custom amenities. Retry before editing.' };
  }
  const selected = metadata.property_amenities.flatMap(row => {
    const amenity = row.amenities as unknown as { name: string } | null;
    return amenity ? [amenity.name] : [];
  });
  const checked = validateCustomAmenities(custom.data ?? []);
  if (checked.error) return { error: 'Existing custom amenities could not be loaded safely.' };
  return { selected, custom: checked.items, revision: revision.data?.revision ?? 0 };
}

export async function saveCombinedAmenities(propertyId: string, names: string[], custom: CustomAmenity[], revision: number) {
  const supabase = await requireAdmin();
  const allowed = new Set(Object.values(amenityGroups).flat());
  const checked = validateCustomAmenities(custom);
  if (!Array.isArray(names) || names.some(name => typeof name !== 'string' || !allowed.has(name)) || checked.error || !Number.isSafeInteger(revision) || revision < 0) return { error: checked.error || 'Invalid amenity selection.' };
  try {
    const { data, error } = await supabase.rpc('save_property_amenities', { p_property_id: propertyId, p_expected_revision: revision, p_standard: [...new Set(names)], p_custom: checked.items });
    if (error) {
      if (error.code === '40001') return { error: 'Another administrator changed these amenities. Refresh amenities before saving again.', conflict: true };
      if (error.code === '22023' || error.code === '23505') return { error: 'Check for invalid or duplicate amenity names.' };
      return { error: 'Could not save amenities. Your changes remain in the form.' };
    }
    if (!Number.isSafeInteger(data)) return { error: 'The save could not be confirmed. Refresh amenities before retrying.', conflict: true };
    revalidatePath('/properties/[slug]', 'page');
    revalidatePath(`/admin/properties/${propertyId}/edit`);
    return { success: 'Amenities saved.', revision: data as number };
  } catch {
    return { error: 'The save could not be confirmed. Refresh amenities before retrying.', conflict: true };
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
