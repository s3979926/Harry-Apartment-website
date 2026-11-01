'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/admin';

export type CreateState = { error?: string };
export async function createProperty(_state: CreateState, form: FormData): Promise<CreateState> {
  const value = (key: string) => { const v = form.get(key); return typeof v === 'string' ? v.trim() : ''; };
  const name=value('name'), slug=value('slug'), description=value('description'), location=value('location');
  const beds=value('bedrooms'), baths=value('bathrooms');
  if (!name || name.length>200 || location.length>300 || description.length>10000 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length>150 || (beds !== '' && (!/^\d+$/.test(beds) || Number(beds)>100)) || (baths !== '' && (!/^\d+$/.test(baths) || Number(baths)>100))) return {error:'Enter a name, a lowercase hyphenated slug, and valid optional bedroom and bathroom counts from 0 to 100.'};
  const supabase=await requireAdmin();
  const {error}=await supabase.rpc('create_property_with_metadata', {p_name:name,p_slug:slug,p_description:description || null,p_location:location || null,p_bedrooms:beds === '' ? null : Number(beds),p_bathrooms:baths === '' ? null : Number(baths)});
  if(error) return {error:error.code==='23505'?'That slug is already in use.':'The property could not be created. Please try again.'};
  revalidatePath('/admin'); revalidatePath('/admin/properties');
  redirect('/admin/properties?success=created');
}
