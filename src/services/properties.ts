import { createClient } from '@supabase/supabase-js';
import { properties as mockProperties, type Property } from '@/data/properties';
import { validateCustomAmenities, type CustomAmenity } from '@/lib/custom-amenities';

/** Missing configuration selects the local demo; configured database failures are surfaced. */
export async function getProperties(): Promise<Property[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return mockProperties.filter(property => property.status === 'published');
  if (!url || !key) throw new Error('Incomplete Supabase configuration. Set both URL and publishable key.');
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.from('properties').select('id,slug,name,location,bedrooms,bathrooms,description,features,image,featured,status,property_metadata(property_images(id,position,is_cover))').eq('status', 'published').order('id');
  if (error) throw new Error(`Unable to load properties: ${error.message}`);
  return data.map(item => {
    const metadata = item.property_metadata as unknown as { property_images: { id: string; position: number; is_cover: boolean }[] } | null;
    const cover = metadata?.property_images.find(image => image.is_cover);
    return { ...item, image: cover ? `/property-images/${cover.id}` : item.image } as Property;
  });
}

export async function getPropertyImages(propertyId: string): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.from('property_metadata').select('property_images(id,position)').eq('property_id', propertyId).maybeSingle();
  if (error) throw new Error('Unable to load property photographs.');
  return (data?.property_images ?? []).sort((a, b) => a.position - b.position).map(image => `/property-images/${image.id}`);
}

export async function getPropertySpecifications(propertyId: string): Promise<Record<string, number | null>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return {};
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.from('property_metadata').select('*').eq('property_id', propertyId).maybeSingle();
  if (error) throw new Error('Unable to load property specifications.');
  return data ?? {};
}

/** Only published property mappings are visible through the anonymous RLS policy. */
export async function getPropertyAmenities(propertyId: string): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.from('property_metadata').select('property_amenities(amenities(name))').eq('property_id', propertyId).maybeSingle();
  if (error) throw new Error('Unable to load property amenities.');
  return (data?.property_amenities ?? []).flatMap(item => {
    const amenity = item.amenities as unknown as { name: string } | null;
    return amenity ? [amenity.name] : [];
  }).sort();
}

export async function getCustomPropertyAmenities(propertyId: string): Promise<CustomAmenity[]> {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.from('property_metadata').select('property_custom_amenities(category,name)').eq('property_id',propertyId).maybeSingle();
  // The reviewed migration is not yet deployed; preserve the current public page.
  if (error && (error.code === 'PGRST200' || error.code === '42P01')) return [];
  if (error) throw new Error('Unable to load custom amenities.');
  return validateCustomAmenities(data?.property_custom_amenities ?? []).items;
}
