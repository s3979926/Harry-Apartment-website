'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';

export async function saveSpecifications(id: string, _previous: { message?: string }, form: FormData) {
  const supabase = await requireAdmin();
  const names = ['beds', 'max_guests', 'size_sqm', 'floor_number', 'living_rooms', 'kitchens', 'balconies'];
  const values: Record<string, number | null> = {};
  for (const name of names) {
    const raw = form.get(name);
    if (typeof raw !== 'string') return { message: 'Invalid specification.' };
    if (!raw.trim()) { values[name] = null; continue; }
    const value = Number(raw);
    if (!Number.isFinite(value) || (name !== 'size_sqm' && !Number.isSafeInteger(value)) || (name !== 'floor_number' && value < 0) || ((name === 'max_guests' || name === 'size_sqm') && value <= 0) || Math.abs(value) > 100000) return { message: 'Check the specification values and try again.' };
    values[name] = value;
  }
  const { data, error } = await supabase.from('property_metadata').update(values).eq('property_id', id).select('property_id').maybeSingle();
  if (error || !data) return { message: 'Specifications could not be saved.' };
  revalidatePath('/properties/[slug]', 'page');
  revalidatePath(`/admin/properties/${id}/edit`);
  return { message: 'Specifications saved.' };
}
