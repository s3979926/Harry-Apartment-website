import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin';
import { AdminShell } from './admin-shell';
import styles from './admin.module.css';

export default async function Admin() {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').select('id,name,location,status,featured').order('name');
  const stats = data && [['Total properties', data.length], ['Published', data.filter(p=>p.status==='published').length], ['Unpublished', data.filter(p=>p.status==='draft').length], ['Featured', data.filter(p=>p.featured).length]] as const;
  return <AdminShell><main><header className={styles.pageHeader}><div><h1>Dashboard</h1><p>Manage your properties and website information.</p></div><Link className="button" href="/admin/properties/new">+ Add Property</Link></header>
    {error || !data || !stats ? <p className="notice" role="alert">Unable to load properties. Please try again.</p> : <><div className={styles.stats}>{stats.map(([label,count])=><div className={styles.stat} key={label}><span className={styles.statLabel}>{label}</span><strong>{count}</strong></div>)}</div>
    <section className={styles.sectionBlock}><h2>Quick actions</h2><div className={styles.quick}><Link href="/admin/properties/new">+ Add new property</Link><Link href="/admin/properties">Manage properties →</Link></div></section>
    <section className={styles.sectionBlock}><h2>Properties</h2><div className={styles.list}>{data.length ? data.slice(0,8).map(p=><div className={styles.row} key={p.id}><div><strong>{p.name}</strong><p>{p.location || 'Location not set'} · <span className={`${styles.badge} ${p.status === 'published' ? styles.published : ''}`}>{p.status === 'draft' ? 'Unpublished' : p.status}</span></p></div><Link href={`/admin/properties/${encodeURIComponent(p.id)}/edit`}>Edit</Link></div>):<div className={styles.row}>No properties found.</div>}</div>{data.length>8 && <p><Link href="/admin/properties">View all properties →</Link></p>}</section></>}
  </main></AdminShell>;
}
