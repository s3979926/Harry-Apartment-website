import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin';
import { CreateForm } from './create-form';
import { AdminShell } from '../../admin-shell';

export default async function NewProperty(){await requireAdmin();return <AdminShell><main><p><Link href="/admin/properties">← Back to properties</Link></p><h1>Add property</h1><p>Start with a name and URL. You can add more details later.</p><div style={{maxWidth:720,marginTop:24}}><CreateForm/></div></main></AdminShell>}
