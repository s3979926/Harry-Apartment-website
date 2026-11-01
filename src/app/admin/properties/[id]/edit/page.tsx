import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/admin';
import { EditForm } from './edit-form';
import { AmenitiesForm } from './amenities-form';
import { ImagesForm } from './images-form';
import { Specifications } from './specifications';

export default async function EditProperty({ params }: { params: Promise<{ id:string }> }) {
  const { id } = await params;
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').select('id,name,location,description,bedrooms,bathrooms').eq('id', id).maybeSingle();
  if (error) return <main className="section wrap"><p className="notice" role="alert">Unable to load this property. Please try again.</p></main>;
  if (!data) notFound();
  const { data: specifications } = await supabase.from('property_metadata').select('*').eq('property_id', id).maybeSingle();
  const { data: metadata, error: amenitiesError } = await supabase.from('property_metadata').select('id,property_amenities(amenities(name))').eq('property_id', id).maybeSingle();
  const { data: images, error: imagesError } = metadata
    ? await supabase.from('property_images').select('id,storage_path,position,is_cover,deletion_requested_at').eq('property_id', metadata.id).order('position')
    : { data: null, error: null };
  const selections = (metadata?.property_amenities ?? []).flatMap(item => {
    const amenity = item.amenities as unknown as { name: string } | null;
    return amenity ? [amenity.name] : [];
  });
  return <main className="section wrap"><p><Link className="text-link" href="/admin/properties">← All Properties</Link></p><h1>Edit property</h1><div style={{maxWidth:720}}><EditForm property={data}/>{specifications && 'beds' in specifications && <Specifications id={id} values={specifications}/ >}{amenitiesError || !metadata ? <p role="alert">Unable to load property amenities. Please reload the page.</p> : <><AmenitiesForm propertyId={id} initial={selections}/>{imagesError ? <p role="alert">Photo management requires the reviewed database migration.</p> : <ImagesForm metadataId={metadata.id} images={images ?? []}/>}</>}</div></main>;
}
