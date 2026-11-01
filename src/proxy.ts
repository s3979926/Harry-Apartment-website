import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    if (request.nextUrl.pathname === '/admin/login') return response;
    return NextResponse.redirect(new URL('/admin/login?error=access', request.url));
  }
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies, headers) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  const { data, error } = await supabase.auth.getClaims();
  if (request.nextUrl.pathname !== '/admin/login') {
    const id = data?.claims?.sub;
    const membership = id && !error ? await supabase.from('administrators').select('user_id').eq('user_id', id).maybeSingle() : null;
    if (!membership?.data || membership.error) {
      const target = request.nextUrl.clone();
      target.pathname = '/admin/login';
      target.search = id ? '?error=access' : '';
      const redirectResponse = NextResponse.redirect(target);
      response.cookies.getAll().forEach(cookie => redirectResponse.cookies.set(cookie));
      return redirectResponse;
    }
  }
  return response;
}

export const config = { matcher: ['/admin/:path*'] };
