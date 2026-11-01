'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';

export async function saveLocationDetails(id:string,_previous:{message:string},form:FormData) {
  const supabase=await requireAdmin();
  const values:Record<string,string|null>={};
  for (const field of ['short_description','city','district','neighbourhood']) {
    const raw=form.get(field);
    if (typeof raw!=='string' || raw.length>(field==='short_description'?500:200)) return {message:'Please check the entered information.'};
    values[field]=raw.trim() || null;
  }
  const {data,error}=await supabase.from('property_metadata').update(values).eq('property_id',id).select('property_id').maybeSingle();
  if(error || !data) return {message:'Location details could not be saved.'};
  revalidatePath('/properties/[slug]','page'); revalidatePath(`/admin/properties/${id}/edit`);
  return {message:'Location details saved.'};
}
