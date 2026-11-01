import 'server-only';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from './server';

export async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (error || !id) redirect('/admin/login');
  const membership = await supabase.from('administrators').select('user_id').eq('user_id', id).maybeSingle();
  if (membership.error || !membership.data) redirect('/admin/login?error=access');
  return supabase;
}
