import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/admin';
import { EditForm } from './edit-form';
import { AmenitiesForm } from './amenities-form';
import { loadAmenitySnapshot } from './amenities-action';
import { ImagesForm } from './images-form';
import { Specifications } from './specifications';
import { EditorSections } from './editor-sections';
import { AdminShell } from '../../../admin-shell';
import styles from '../../../admin.module.css';
import { updatePropertyFlag } from '../../actions';
import { LocationForm } from './location-form';

export default async function EditProperty({ params, searchParams }: { params: Promise<{ id:string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from('properties').select('id,slug,status,featured,name,location,description,bedrooms,bathrooms,features').eq('id', id).maybeSingle();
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
  const amenitySnapshot = await loadAmenitySnapshot(id);
  const publishing = <div className="panel"><h2>Publishing</h2><p>Current status: <strong>{data.status === 'draft' ? 'Unpublished' : data.status}</strong>{data.featured && ' · Featured'}</p><div className="button-row"><form action={updatePropertyFlag}><input type="hidden" name="id" value={id}/><input type="hidden" name="field" value="status"/><input type="hidden" name="value" value={data.status==='published'?'draft':'published'}/><button className="button">{data.status==='published'?'Unpublish':'Publish property'}</button></form><form action={updatePropertyFlag}><input type="hidden" name="id" value={id}/><input type="hidden" name="field" value="featured"/><input type="hidden" name="value" value={data.featured?'false':'true'}/><button className="button">{data.featured?'Remove featured':'Mark as featured'}</button></form></div><p>Publishing requires a public location.</p></div>;
  return <AdminShell><main><p><Link href="/admin/properties">← Back to properties</Link></p><header className={styles.pageHeader}><div><h1>Edit property</h1><p>{data.name} · <span className={`${styles.badge} ${data.status==='published'?styles.published:''}`}>{data.status === 'draft' ? 'Unpublished' : data.status}</span></p></div>{data.status==='published' && <Link className="button" href={`/properties/${data.slug}`}>View public page</Link>}</header>{created === '1' && <p className="notice" role="status">Property created as unpublished. You can now add photos.</p>}<div style={{maxWidth:900}}><EditorSections basic={<><p>Property URL: <code>/properties/{data.slug}</code></p><EditForm property={data}/>{specifications && <LocationForm id={id} values={specifications}/>}</>} details={specifications && 'beds' in specifications ? <Specifications id={id} values={specifications}/> : <p>Specifications unavailable.</p>} amenities={amenitiesError || !metadata || (amenitySnapshot.error && !amenitySnapshot.migrationMissing) ? <p role="alert">Unable to load amenities.</p> : <AmenitiesForm propertyId={id} initial={amenitySnapshot.selected ?? selections} initialCustom={amenitySnapshot.custom} initialRevision={amenitySnapshot.revision}/>} photos={imagesError || !metadata ? <p role="alert">Unable to load photos.</p> : <ImagesForm metadataId={metadata.id} images={images ?? []}/>} publishing={publishing}/></div></main></AdminShell>;
}
