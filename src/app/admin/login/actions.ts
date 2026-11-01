'use server';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function login(formData: FormData) {
  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) redirect('/admin/login?error=credentials');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    // A connectivity failure is not evidence that the supplied credentials are wrong.
    if (error.name === 'AuthRetryableFetchError' || error.status === 0 || (error.status !== undefined && error.status >= 500)) {
      redirect('/admin/login?error=unavailable');
    }
    redirect('/admin/login?error=credentials');
  }
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const id = claims?.claims?.sub;
  const membership = id && !claimsError ? await supabase.from('administrators').select('user_id').eq('user_id', id).maybeSingle() : null;
  if (!membership?.data || membership.error) {
    await supabase.auth.signOut();
    redirect('/admin/login?error=access');
  }
  redirect('/admin');
}

export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/admin/login');
}
