'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';

export type PropertySnapshot = { name: string; location: string | null; description: string | null; bedrooms: number | null; bathrooms: number | null; features: string[] };
export type EditState = { error?: string; success?: string; saved?: PropertySnapshot };

export async function saveProperty(id: string, expected: PropertySnapshot, _previous: EditState, form: FormData): Promise<EditState> {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const name = text('name');
  const location = text('location');
  const description = text('description');
  const rawFeatures = form.get('features');
  if (typeof rawFeatures !== 'string' || rawFeatures.length > 10000 || !Array.isArray(expected?.features) || !expected.features.every(item => typeof item === 'string')) return { error: 'Please check the property highlights.' };
  const features = rawFeatures === expected.features.join('\n') ? expected.features : rawFeatures.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const bedroomsText = text('bedrooms');
  const bathroomsText = text('bathrooms');
  if (!name || (bedroomsText && !/^\d+$/.test(bedroomsText)) || (bathroomsText && !/^\d+$/.test(bathroomsText))) {
    return { error: 'Enter a name and valid optional bedroom and bathroom counts.' };
  }
  const bedrooms = bedroomsText === '' ? null : Number(bedroomsText);
  const bathrooms = bathroomsText === '' ? null : Number(bathroomsText);
  if ((bedrooms !== null && (!Number.isSafeInteger(bedrooms) || bedrooms > 100)) || (bathrooms !== null && (!Number.isSafeInteger(bathrooms) || bathrooms > 100)) || name.length > 200 || location.length > 300 || description.length > 10000) {
    return { error: 'One or more values are outside the allowed limits.' };
  }
  const supabase = await requireAdmin();
  const saved = { name, location: location || null, description: description || null, bedrooms, bathrooms, features };
  let query = supabase.from('properties').update(saved).eq('id', id);
  query = query.eq('features', `{${expected.features.map(value => JSON.stringify(value)).join(',')}}`);
  for (const field of ['name', 'location', 'description', 'bedrooms', 'bathrooms'] as const) {
    const value = expected?.[field];
    if (value === undefined) return { error: 'The saved version is unavailable. Reload the page and try again.' };
    query = value === null ? query.is(field, null) : query.eq(field, value);
  }
  const { data, error } = await query.select('slug').maybeSingle();
  if (error) return { error: 'The property could not be saved. Your edits remain in the form.' };
  if (!data) return { error: 'This property changed since you opened it. Copy your edits, reload, and try again.' };
  revalidatePath('/');
  revalidatePath('/properties');
  revalidatePath(`/properties/${data.slug}`);
  revalidatePath('/admin');
  revalidatePath('/admin/properties');
  return { success: 'Property saved.', saved };
}
