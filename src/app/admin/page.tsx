import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin';
import { logout } from './login/actions';

export default async function Admin() {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').select('id,name,location,status,featured').order('name');
  return <main className="section wrap"><p className="eyebrow">HARRY APARTMENTS</p><h1>Admin dashboard</h1>
    <div className="button-row"><Link className="button" href="/admin/properties">All Properties</Link><Link className="button" href="/admin/properties/new">Add Property</Link><form action={logout}><button className="button" type="submit">Sign out</button></form></div>
    {error ? <p className="notice" role="alert">Unable to load properties. Please try again.</p> : <>
      <div className="benefit-grid"><div><h3>{data.length}</h3><p>Total properties</p></div><div><h3>{data.filter(p=>p.status==='published').length}</h3><p>Published</p></div><div><h3>{data.filter(p=>p.status==='draft').length}</h3><p>Drafts</p></div><div><h3>{data.filter(p=>p.featured).length}</h3><p>Featured</p></div></div>
      <h2 style={{marginTop:70}}>Properties</h2><div className="panel">{data.length ? data.map(p=><p key={p.id}>{p.name} · {p.location} · {p.status}</p>) : <p>No properties found.</p>}</div>
    </>}
  </main>;
}
