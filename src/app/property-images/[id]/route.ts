import { createSupabaseServerClient } from '@/lib/supabase/server';

// Both metadata and Storage reads run as the visitor. Their RLS policies deny
// anonymous access to draft images; do not cache responses across sessions.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return new Response(null, { status: 404 });
  const supabase = await createSupabaseServerClient();
  let { data: image, error } = await supabase.from('property_images').select('storage_path').eq('id', id).is('deletion_requested_at', null).maybeSingle();
  // The existing database has no pending state until the reviewed migration is applied.
  if (error?.code === '42703') ({ data: image, error } = await supabase.from('property_images').select('storage_path').eq('id', id).maybeSingle());
  if (error || !image) return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  const { data, error: downloadError } = await supabase.storage.from('property-images').download(image.storage_path);
  if (downloadError || !data) return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  return new Response(data, { headers: { 'Content-Type': data.type || 'application/octet-stream', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
