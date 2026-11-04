import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin';
import { CreateForm } from './create-form';
import { AdminShell } from '../../admin-shell';
import styles from '../../admin.module.css';

export default async function NewProperty(){const supabase=await requireAdmin();const {error}=await supabase.from('property_amenity_revisions').select('revision').limit(1);return <AdminShell><main><p><Link href="/admin/properties">← Back to properties</Link></p><header className={styles.pageHeader}><div><h1>Add property</h1><p>Enter the property details before creating an unpublished property.</p></div></header><div style={{maxWidth:900}}><CreateForm customAvailable={!error}/></div></main></AdminShell>}
