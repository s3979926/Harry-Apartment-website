'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { amenityGroups } from '@/lib/amenities';
import { saveAmenities, saveCombinedAmenities } from '../[id]/edit/amenities-action';
import { validateCustomAmenities } from '@/lib/custom-amenities';

export type CreateState = { error?: string; createdId?: string; metadataId?: string };
export async function createProperty(_state: CreateState, form: FormData): Promise<CreateState> {
  const value = (key: string) => { const v = form.get(key); return typeof v === 'string' ? v.trim() : ''; };
  const name=value('name'), slug=value('slug'), description=value('description'), location=value('location');
  const beds=value('bedrooms'), baths=value('bathrooms');
  const features=value('features');
  const specs = ['beds', 'max_guests', 'size_sqm', 'floor_number', 'living_rooms', 'kitchens', 'balconies'] as const;
  const metadata: Record<string, string | number | null> = {};
  for (const field of specs) {
    const raw=value(field); const number=Number(raw);
    if (raw && (!Number.isFinite(number) || (field !== 'size_sqm' && !Number.isSafeInteger(number)) || (field !== 'floor_number' && number < 0) || ((field === 'size_sqm' || field === 'max_guests') && number <= 0) || Math.abs(number) > 100000)) return {error:'Check the property specifications and try again.'};
    metadata[field]=raw ? number : null;
  }
  for (const field of ['short_description', 'city', 'district', 'neighbourhood']) {
    const raw=value(field);
    if (raw.length > (field === 'short_description' ? 500 : 200)) return {error:'Check the additional location details and try again.'};
    metadata[field]=raw || null;
  }
  const amenities=form.getAll('amenities');
  let custom: unknown;
  try { custom=JSON.parse(value('customAmenities') || '[]'); } catch { return {error:'Invalid custom amenities.'}; }
  const checked=validateCustomAmenities(custom);
  if (checked.error) return {error:checked.error};
  const allowed=new Set(Object.values(amenityGroups).flat());
  if (features.length > 10000 || amenities.some(item => typeof item !== 'string' || !allowed.has(item))) return {error:'Check the highlights and amenities and try again.'};
  if (!name || name.length>200 || location.length>300 || description.length>10000 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length>150 || (beds !== '' && (!/^\d+$/.test(beds) || Number(beds)>100)) || (baths !== '' && (!/^\d+$/.test(baths) || Number(baths)>100))) return {error:'Enter a name, a lowercase hyphenated slug, and valid optional bedroom and bathroom counts from 0 to 100.'};
  const supabase=await requireAdmin();
  const {data,error}=await supabase.rpc('create_property_with_metadata', {p_name:name,p_slug:slug,p_description:description || null,p_location:location || null,p_bedrooms:beds === '' ? null : Number(beds),p_bathrooms:baths === '' ? null : Number(baths)});
  if(error) return {error:error.code==='23505'?'That slug is already in use.':'The property could not be created. Please try again.'};
  if(typeof data !== 'string' || !data) return {error:'The property was created, but its editor could not be opened. Check the property list before retrying.'};
  const failed: string[] = [];
  try {
    if (features) {
      const {data: saved, error: featureError}=await supabase.from('properties').update({features:features.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)}).eq('id',data).select('id').maybeSingle();
      if (featureError || !saved) failed.push('highlights');
    }
    const {data: savedMetadata, error: metadataError}=await supabase.from('property_metadata').update(metadata).eq('property_id',data).select('property_id').maybeSingle();
    if (metadataError || !savedMetadata) failed.push('additional details');
    const {error: revisionError}=await supabase.from('property_amenity_revisions').select('revision').limit(1);
    if (amenities.length || checked.items.length) {
      const migrationMissing=revisionError && (revisionError.code==='42P01' || revisionError.code==='PGRST205');
      const result=revisionError ? (migrationMissing && !checked.items.length ? await saveAmenities(data, amenities as string[]) : {error:'Could not verify the amenities database.'}) : await saveCombinedAmenities(data, amenities as string[], checked.items, 0);
      if (result.error) failed.push('amenities');
    }
  } catch {
    failed.push('some additional information');
  }
  revalidatePath('/admin'); revalidatePath('/admin/properties');
  if (failed.length) return {createdId:data,error:`The unpublished property was created, but ${failed.join(', ')} could not be saved. Open the editor to review and retry; do not create it again.`};
  const {data: mapping, error: mappingError}=await supabase.from('property_metadata').select('id').eq('property_id',data).maybeSingle();
  if (mappingError || !mapping) return {createdId:data,error:'Property created, but its photo folder could not be loaded. Open the editor and try again.'};
  return {createdId:data,metadataId:mapping.id};
}
