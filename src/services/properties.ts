import { createClient } from '@supabase/supabase-js';
import { properties as mockProperties, type Property } from '@/data/properties';

/** Missing configuration selects the local demo; configured database failures are surfaced. */
export async function getProperties(): Promise<Property[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return mockProperties.filter(property => property.status === 'published');
  if (!url || !key) throw new Error('Incomplete Supabase configuration. Set both URL and publishable key.');
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.from('properties').select('id,slug,name,location,bedrooms,bathrooms,description,features,image,featured,status').eq('status', 'published').order('id');
  if (error) throw new Error(`Unable to load properties: ${error.message}`);
  return data as Property[];
}
