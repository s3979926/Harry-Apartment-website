'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/admin';

export async function updatePropertyFlag(formData: FormData) {
  const id = formData.get('id');
  const field = formData.get('field');
  const value = formData.get('value');
  if (typeof id !== 'string' || !id || (field !== 'status' && field !== 'featured')) {
    redirect('/admin/properties?error=invalid');
  }
  const update = field === 'status'
    ? (value === 'draft' || value === 'published' ? { status: value } : null)
    : (value === 'true' || value === 'false' ? { featured: value === 'true' } : null);
  if (!update) redirect('/admin/properties?error=invalid');
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').update(update).eq('id', id).select('slug').maybeSingle();
  if (error?.code === '23514' && field === 'status' && value === 'published') redirect('/admin/properties?error=location');
  if (error || !data) redirect('/admin/properties?error=save');
  revalidatePath('/');
  revalidatePath('/properties');
  revalidatePath(`/properties/${data.slug}`);
  revalidatePath('/admin');
  redirect('/admin/properties?success=updated');
}

export async function deleteProperty(formData: FormData) {
  const id = formData.get('id');
  if (typeof id !== 'string' || !id) redirect('/admin/properties?error=invalid');
  const supabase = await requireAdmin();
  const { data: property, error: findError } = await supabase.from('properties').select('slug').eq('id', id).maybeSingle();
  if (findError || !property) redirect('/admin/properties?error=delete');
  const { data, error } = await supabase.from('properties').delete().eq('id', id).select('id').maybeSingle();
  if (error?.code === '23503') redirect('/admin/properties?error=images');
  if (error || !data) redirect('/admin/properties?error=delete');
  revalidatePath('/'); revalidatePath('/properties'); revalidatePath(`/properties/${property.slug}`); revalidatePath('/admin');
  redirect('/admin/properties?success=deleted');
}
