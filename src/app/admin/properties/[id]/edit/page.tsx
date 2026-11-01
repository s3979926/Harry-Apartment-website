import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/admin';
import { EditForm } from './edit-form';

export default async function EditProperty({ params }: { params: Promise<{ id:string }> }) {
  const { id } = await params;
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').select('id,name,location,description,bedrooms,bathrooms').eq('id', id).maybeSingle();
  if (error) return <main className="section wrap"><p className="notice" role="alert">Unable to load this property. Please try again.</p></main>;
  if (!data) notFound();
  return <main className="section wrap"><p><Link className="text-link" href="/admin/properties">← All Properties</Link></p><h1>Edit property</h1><p>Additional property fields and photo management are not yet available here.</p><div style={{maxWidth:720}}><EditForm property={data}/></div></main>;
}
