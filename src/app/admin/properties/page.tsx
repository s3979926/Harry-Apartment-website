import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin';
import { updatePropertyFlag } from './actions';
import { DeleteButton } from './delete-button';

type Search = { q?: string; filter?: string; error?: string; success?: string };
export default async function PropertyManagement({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').select('id,slug,name,location,bedrooms,bathrooms,status,featured').order('name');
  const q = (params.q ?? '').trim().toLowerCase();
  const filtered = (data ?? []).filter(p => p.name.toLowerCase().includes(q) &&
    (params.filter === 'published' ? p.status === 'published' : params.filter === 'draft' ? p.status === 'draft' : params.filter === 'featured' ? p.featured : true));
  return <main className="section wrap"><p className="eyebrow">HARRY APARTMENTS</p><h1>All Properties</h1>
    <p><Link className="text-link" href="/admin">← Dashboard</Link></p><p><Link className="button" href="/admin/properties/new">Add Property</Link></p>
    <form className="filter"><input name="q" defaultValue={params.q} placeholder="Search by name" aria-label="Search by name"/><select name="filter" defaultValue={params.filter ?? ''} aria-label="Filter properties"><option value="">All properties</option><option value="published">Published</option><option value="draft">Draft</option><option value="featured">Featured</option></select><button className="button">Apply</button></form>
    {params.success && <p className="notice" role="status">{params.success === 'created' ? 'Draft property created.' : params.success === 'deleted' ? 'Property deleted.' : 'Property updated.'}</p>}{params.error && <p className="notice" role="alert">{params.error === 'images' ? 'This property has stored images. Remove its images before deleting it.' : params.error === 'location' ? 'Add a public location before publishing this property.' : 'The change could not be saved. Please try again.'}</p>}
    {error ? <p className="notice" role="alert">Unable to load properties.</p> : filtered.length === 0 ? <p>No properties match your search.</p> : <div className="panel">{filtered.map(p => <article key={p.id} style={{padding:'20px 0',borderBottom:'1px solid #e6ded2'}}><h3>{p.name}</h3><p>{[p.location, p.bedrooms == null ? null : `${p.bedrooms} bedrooms`, p.bathrooms == null ? null : `${p.bathrooms} bathrooms`, p.status, p.featured ? 'Featured' : null].filter(Boolean).join(' · ')}</p><div className="button-row"><Link className="text-link" href={`/admin/properties/${encodeURIComponent(p.id)}/edit`}>Edit</Link>{p.status === 'published' && <Link className="text-link" href={`/properties/${p.slug}`}>View</Link>}<form action={updatePropertyFlag}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="field" value="status"/><input type="hidden" name="value" value={p.status === 'published' ? 'draft' : 'published'}/><button className="button" type="submit">{p.status === 'published' ? 'Unpublish' : 'Publish'}</button></form><form action={updatePropertyFlag}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="field" value="featured"/><input type="hidden" name="value" value={p.featured ? 'false' : 'true'}/><button className="button" type="submit">{p.featured ? 'Unfeature' : 'Feature'}</button></form><DeleteButton id={p.id} name={p.name}/></div></article>)}</div>}
    <p style={{marginTop:25}}>Edit a property to manage its photos.</p>
  </main>;
}
