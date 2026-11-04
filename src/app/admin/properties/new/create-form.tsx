'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { createProperty } from './actions';
import Link from 'next/link';
import { amenityGroups } from '@/lib/amenities';
import { EditorSections } from '../[id]/edit/editor-sections';
import styles from '../../admin.module.css';
import { StagedGallery, type StagedPhoto } from './staged-gallery';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { CustomAmenityEditor } from '@/components/custom-amenity-editor';
import { customAmenityCategories, type CustomAmenity } from '@/lib/custom-amenities';

const extensions: Record<string,string> = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' };

export function CreateForm({customAvailable=false}:{customAvailable?:boolean}){
  const [pending,startTransition]=useTransition();
  const [error,setError]=useState('');
  const [progress,setProgress]=useState('');
  const [created,setCreated]=useState<{id:string;metadataId:string}|null>(null);
  const [uncertain,setUncertain]=useState(false);
  const [photos,setPhotos]=useState<StagedPhoto[]>([]);
  const [cover,setCover]=useState<string|null>(null);
  const uploaded=useRef<Record<string,string>>({});
  const [dirty,setDirty]=useState(false);
  const router=useRouter();
  const photoRef=useRef<StagedPhoto[]>([]);
  useEffect(()=>{ photoRef.current=photos; },[photos]);
  useEffect(()=>()=>{ photoRef.current.forEach(photo=>URL.revokeObjectURL(photo.url)); },[]);
  useEffect(()=>{ const warn=(event:BeforeUnloadEvent)=>{if(dirty)event.preventDefault();};const warnLink=(event:MouseEvent)=>{if(!dirty||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const link=event.target instanceof Element?event.target.closest('a[href]'):null;if(link instanceof HTMLAnchorElement&&link.target!=='_blank'&&!window.confirm('Leave this page and discard unsaved creation changes?')){event.preventDefault();event.stopPropagation();}};window.addEventListener('beforeunload',warn);document.addEventListener('click',warnLink,true);return()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',warnLink,true);}; },[dirty]);
  const [slug,setSlug]=useState('');
  const [edited,setEdited]=useState(false);
  const [customAmenities,setCustomAmenities]=useState<CustomAmenity[]>([]);
  const addPhotos=(files:File[])=>{
    const accepted=files.filter(file=>extensions[file.type] && file.size>0 && file.size<=10*1024*1024);
    if(accepted.length!==files.length)setError('Choose JPEG, PNG or WebP images up to 10 MB.'); else setError('');
    const entries=accepted.map(file=>({id:crypto.randomUUID(),file,url:URL.createObjectURL(file)}));
    setPhotos(current=>[...current,...entries]);setCover(current=>current ?? entries[0]?.id ?? null);if(entries.length)setDirty(true);
  };
  const save = (form: FormData) => startTransition(async()=>{
    setError('');
    let target=created;
    if(!target){
      setProgress('Creating unpublished property…');
      let result;
      try { result=await createProperty({},form); } catch { setProgress('');setUncertain(true);setError('Creation could not be confirmed. Check the property list before trying again to avoid a duplicate.');return; }
      if(result.error || !result.createdId || !result.metadataId){setProgress('');setError(result.error || 'Unable to create the property.');if(result.createdId)setCreated({id:result.createdId,metadataId:''});return;}
      target={id:result.createdId,metadataId:result.metadataId};setCreated(target);
    }
    if(!target.metadataId){setProgress('');setError('The property exists, but its photo information is unavailable. Open the editor to continue.');return;}
    try {
    const supabase=createSupabaseBrowserClient();
    for(let i=0;i<photos.length;i++){
      const photo=photos[i];if(uploaded.current[photo.id])continue;
      setProgress(`Uploading photo ${i+1} of ${photos.length}…`);
      const path=`${target.metadataId}/${photo.id}.${extensions[photo.file.type]}`;
      const {error:uploadError}=await supabase.storage.from('property-images').upload(path,photo.file,{contentType:photo.file.type,upsert:false});
      if(uploadError){
        const {data:found,error:listError}=await supabase.storage.from('property-images').list(target.metadataId,{search:`${photo.id}.${extensions[photo.file.type]}`,limit:100});
        if(listError || !found?.some(item=>item.name===`${photo.id}.${extensions[photo.file.type]}`)){setProgress('');setError('Photo upload failed. The property is unpublished; retry to continue without creating another property.');return;}
      }
      const {data:imageId,error:registerError}=await supabase.rpc('register_property_image',{p_property_id:target.metadataId,p_storage_path:path,p_alt_text:photo.file.name.slice(0,200)});
      if(registerError || typeof imageId!=='string'){setProgress('');setError('A photo was uploaded but registration could not be confirmed. Open the editor and reconcile the upload before retrying.');setCreated({...target,metadataId:''});return;}
      uploaded.current[photo.id]=imageId;
    }
    if(photos.length){
      setProgress('Saving photo order…');
      const {data:current,error:readError}=await supabase.from('property_images').select('id,is_cover,position').eq('property_id',target.metadataId).is('deletion_requested_at',null).order('position');
      const desired=photos.map(photo=>uploaded.current[photo.id]);
      if(readError || !current || desired.some(id=>!id)){setProgress('');setError('Could not verify photo order. Retry to continue.');return;}
      const {error:orderError}=await supabase.rpc('set_property_image_order',{p_property_id:target.metadataId,p_expected_ids:current.map(image=>image.id),p_expected_cover:current.find(image=>image.is_cover)?.id ?? null,p_image_ids:desired,p_cover_id:cover ? uploaded.current[cover] : null});
      if(orderError){setProgress('');setError('Photo order could not be saved. Retry, or open the editor to review the gallery.');return;}
    }
    setDirty(false);router.push('/admin/properties?success=created');
    } catch {
      setProgress('');setCreated({...target,metadataId:''});setError('The property was created, but a photo operation could not be confirmed. Open the editor to review the gallery before retrying.');
    }
  });
  const basic=<>
    <label>Property name<input name="name" maxLength={200} required onChange={event=>{if(!edited)setSlug(event.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));}}/></label>
    <label>URL slug<input name="slug" value={slug} onChange={event=>{setEdited(true);setSlug(event.target.value);}} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={150} placeholder="e.g. city-apartment" required/></label>
    <label>Public location (required before publishing)<input name="location" maxLength={300}/></label>
    <label>Description (optional)<textarea name="description" maxLength={10000}/></label>
    <label>Property highlights (optional)<textarea name="features" maxLength={10000}/></label>
    <label>Bedrooms (optional)<input name="bedrooms" type="number" min="0" max="100" step="1"/></label>
    <label>Bathrooms (optional)<input name="bathrooms" type="number" min="0" max="100" step="1"/></label>
    <label>Short description (optional)<textarea name="short_description" maxLength={500}/></label>
    {(['city','district','neighbourhood'] as const).map(field=><label key={field}>{field[0].toUpperCase()+field.slice(1)} (optional)<input name={field} maxLength={200}/></label>)}
  </>;
  const details=<div className="form">{([['beds','Beds','1'],['max_guests','Guest capacity','1'],['size_sqm','Size (m²)','0.01'],['floor_number','Floor number','1'],['living_rooms','Living rooms','1'],['kitchens','Kitchens','1'],['balconies','Balconies','1']] as const).map(([name,label,step])=><label key={name}>{label} (optional)<input name={name} type="number" step={step} min={name==='floor_number'?undefined:name==='size_sqm'?'0.01':name==='max_guests'?'1':'0'}/></label>)}</div>;
  const amenities=<div className="panel"><input type="hidden" name="customAmenities" value={JSON.stringify(customAmenities.filter(item=>item.name.trim()))}/>{Object.entries(amenityGroups).map(([group,options])=><fieldset className={styles.amenityGroup} key={group}><legend>{group}</legend><div>{options.map(name=><label key={name}><input type="checkbox" name="amenities" value={name}/>{' '}{name}</label>)}</div>{customAvailable && customAmenityCategories.includes(group as typeof customAmenityCategories[number]) && <CustomAmenityEditor category={group as typeof customAmenityCategories[number]} items={customAmenities} onChange={items=>{setCustomAmenities(items);setDirty(true);}}/>}</fieldset>)}</div>;
  const stagedPhotos=<StagedGallery photos={photos} cover={cover} disabled={pending || !!created} message={error} onAdd={addPhotos} onChange={setPhotos} onCover={setCover} onRemove={photo=>{URL.revokeObjectURL(photo.url);setPhotos(current=>current.filter(item=>item.id!==photo.id));if(cover===photo.id)setCover(photos.find(item=>item.id!==photo.id)?.id ?? null);}}/>;
  return <form className="form" noValidate onSubmit={event=>{event.preventDefault();if(pending||uncertain)return;if(!created&&!event.currentTarget.checkValidity()){setError('Check the required name and slug, and review any invalid values in Basic information or Property details.');return;}save(new FormData(event.currentTarget));}} onChange={()=>setDirty(true)}>
    <EditorSections basic={<fieldset disabled={pending || !!created} className="form" style={{border:0,padding:0,margin:0}}>{basic}</fieldset>} details={<fieldset disabled={pending || !!created} style={{border:0,padding:0,margin:0}}>{details}</fieldset>} amenities={<fieldset disabled={pending || !!created} style={{border:0,padding:0,margin:0}}>{amenities}</fieldset>} photos={stagedPhotos} publishing={<div className="panel"><h2>Publishing</h2><p>New properties are unpublished. No record is created until you select Create property.</p><button className="button" disabled={pending || uncertain || (!!created && !created.metadataId)}>{pending ? progress || 'Saving…' : created ? 'Retry photo upload' : 'Create property'}</button>{progress && <p role="status">{progress}</p>}{error && <p className="notice" role="alert">{error} {created && <Link href={`/admin/properties/${encodeURIComponent(created.id)}/edit`}>Open property editor</Link>}</p>}</div>}/>
  </form>;
}
