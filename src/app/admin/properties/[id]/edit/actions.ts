'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';

export type EditState = { error?: string; success?: string };

export async function saveProperty(id: string, _previous: EditState, form: FormData): Promise<EditState> {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const name = text('name');
  const location = text('location');
  const description = text('description');
  const bedroomsText = text('bedrooms');
  const bathroomsText = text('bathrooms');
  if (!name || !location || !description || !/^\d+$/.test(bedroomsText) || !/^\d+$/.test(bathroomsText)) {
    return { error: 'Complete all fields and enter whole, non-negative bedroom and bathroom counts.' };
  }
  const bedrooms = Number(bedroomsText);
  const bathrooms = Number(bathroomsText);
  if (!Number.isSafeInteger(bedrooms) || !Number.isSafeInteger(bathrooms) || bedrooms > 100 || bathrooms > 100 || name.length > 200 || location.length > 300 || description.length > 10000) {
    return { error: 'One or more values are outside the allowed limits.' };
  }
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties')
    .update({ name, location, description, bedrooms, bathrooms })
    .eq('id', id).select('slug').maybeSingle();
  if (error || !data) return { error: 'The property could not be saved. Your edits remain in the form.' };
  revalidatePath('/');
  revalidatePath('/properties');
  revalidatePath(`/properties/${data.slug}`);
  revalidatePath('/admin');
  revalidatePath('/admin/properties');
  return { success: 'Property saved.' };
}
