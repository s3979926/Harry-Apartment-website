import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/admin';
import { CreateForm } from './create-form';

export default async function NewProperty(){await requireAdmin();return <main className="section wrap"><p><Link className="text-link" href="/admin/properties">← All Properties</Link></p><h1>Add property</h1><div style={{maxWidth:720}}><CreateForm/></div></main>}
