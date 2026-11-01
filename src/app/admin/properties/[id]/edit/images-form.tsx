'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Star, Trash2, Upload, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import styles from './images-form.module.css';

type ImageRow = { id: string; storage_path: string; position: number | null; is_cover: boolean; deletion_requested_at: string | null };
const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function Preview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!types[file.type] || file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setUrl(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
    return () => { reader.onload = null; reader.abort(); };
  }, [file]);
  return <li className={styles.preview}>{url && <img src={url} alt=""/>}<span title={file.name}>{file.name}</span><button type="button" onClick={onRemove} aria-label={`Remove ${file.name} from selection`}><X size={16}/></button></li>;
}

function PhotoCard({ image, index, count, disabled, membershipDisabled, indicator, action }: { image: ImageRow; index: number; count: number; disabled: boolean; membershipDisabled: boolean; indicator: 'before' | 'after' | null; action: (kind: 'cover' | 'up' | 'down' | 'delete', image: ImageRow) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: image.id, disabled });
  return <article ref={setNodeRef} className={`${styles.card} ${image.is_cover ? styles.cover : ''} ${isDragging ? styles.dragging : ''} ${indicator === 'before' ? styles.insertBefore : indicator === 'after' ? styles.insertAfter : ''}`} style={{ transform: CSS.Transform.toString(transform), transition }}>
    <div className={styles.photo}><img src={`/property-images/${image.id}`} alt={`Property photo ${index + 1}`}/>{image.is_cover && <span className={styles.badge}><Star size={13} fill="currentColor"/> Cover Photo</span>}<button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} className={styles.handle} aria-label={`Drag photo ${index + 1} to reorder`}><GripVertical size={19}/></button></div>
    <div className={styles.cardActions}><button type="button" className={styles.coverButton} disabled={disabled || membershipDisabled || image.is_cover} onClick={() => action('cover', image)}><Star size={15}/>{image.is_cover ? 'Cover photo' : 'Set as cover'}</button><div className={styles.iconGroup}><button type="button" disabled={disabled || index === 0} onClick={() => action('up',image)} aria-label={`Move photo ${index + 1} up`}><ArrowUp size={17}/></button><button type="button" disabled={disabled || index === count - 1} onClick={() => action('down',image)} aria-label={`Move photo ${index + 1} down`}><ArrowDown size={17}/></button><button type="button" disabled={disabled || membershipDisabled} onClick={() => action('delete',image)} aria-label={`Delete photo ${index + 1}`}><Trash2 size={17}/></button></div></div>
  </article>;
}

export function ImagesForm({ metadataId, images }: { metadataId: string; images: ImageRow[] }) {
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState('');
  const [operation, setOperation] = useState('');
  const [draggingFile, setDraggingFile] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const [savedImages, setSavedImages] = useState(() => images.filter(image => !image.deletion_requested_at));
  const [order, setOrder] = useState(() => images.filter(image => !image.deletion_requested_at).map(image => image.id));
  const [conflict, setConflict] = useState(false);
  const [dragTarget, setDragTarget] = useState<{ active: string; over: string } | null>(null);
  const [lastServerImages, setLastServerImages] = useState(() => JSON.stringify(images));
  const serverImages = JSON.stringify(images);
  const dirty = order.length !== savedImages.length || order.some((id, index) => id !== savedImages[index]?.id);
  const hasConflict = conflict || (dirty && serverImages !== lastServerImages);
  const activeImages = order.flatMap(id => { const image = savedImages.find(item => item.id === id); return image ? [image] : []; });
  if (!dirty && serverImages !== lastServerImages) {
    setLastServerImages(serverImages);
    const active = images.filter(image => !image.deletion_requested_at);
    setSavedImages(active); setOrder(active.map(image => image.id)); setConflict(false);
  }
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const warnNavigation = (event: MouseEvent) => {
      if (!dirty || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (link instanceof HTMLAnchorElement && link.target !== '_blank' && !window.confirm('You have an unsaved photo order. Leave without saving?')) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', warnNavigation, true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', warnNavigation, true); };
  }, [dirty]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const selectFiles = (incoming: File[]) => {
    const valid = incoming.filter(file => types[file.type] && file.size > 0 && file.size <= 10 * 1024 * 1024);
    setFiles(current => [...current, ...valid]);
    setMessage(valid.length === incoming.length ? '' : 'Some files were skipped. Choose JPEG, PNG or WebP images up to 10 MB.');
  };
  const saveOrder = () => startTransition(async () => {
    const currentIds = savedImages.map(item => item.id);
    const cover = savedImages.find(item => item.is_cover)?.id ?? null;
    const desiredIds = [...order];
    setOperation('Saving photo order...'); setMessage('');
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc('set_property_image_order', { p_property_id: metadataId, p_expected_ids: currentIds, p_expected_cover: cover, p_image_ids: desiredIds, p_cover_id: cover });
    setOperation('');
    if (error) {
      setConflict(error.code === '40001');
      setMessage(error.code === '40001' ? 'The photo gallery was updated by another administrator. Refresh the gallery to continue.' : 'Photo order could not be saved. Your changes are still here; please try again.');
      return;
    }
    setSavedImages(desiredIds.map(id => savedImages.find(image => image.id === id)!));
    setConflict(false); setMessage('Photo order saved successfully.');
  });
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragTarget(null);
    if (!over || active.id === over.id || pending) return;
    const from = activeImages.findIndex(item => item.id === active.id), to = activeImages.findIndex(item => item.id === over.id);
    if (from >= 0 && to >= 0) { setOrder(current => arrayMove(current, from, to)); setMessage(''); }
  };
  const updateImage = (kind: 'cover' | 'up' | 'down' | 'delete', image: ImageRow) => {
    if (kind === 'up' || kind === 'down') {
      setOrder(current => { const index = current.indexOf(image.id), target = index + (kind === 'up' ? -1 : 1); return index < 0 || target < 0 || target >= current.length ? current : arrayMove(current, index, target); });
      setMessage(''); return;
    }
    if (dirty) { setMessage('Save or discard the photo order before changing the gallery.'); return; }
    startTransition(async () => {
    const supabase = createSupabaseBrowserClient();
    if (kind === 'delete') {
      if (!image.deletion_requested_at && !window.confirm(`Delete photo ${activeImages.findIndex(item => item.id === image.id) + 1}? This cannot be undone.`)) return;
      const { data: path, error: requestError } = await supabase.rpc('request_property_image_deletion', { p_property_id: metadataId, p_image_id: image.id });
      if (requestError || typeof path !== 'string') { setMessage('Could not start deletion. Reload and try again.'); router.refresh(); return; }
      const { error: storageError } = await supabase.storage.from('property-images').remove([path]);
      if (storageError) {
        const slash = path.lastIndexOf('/');
        const folder = path.slice(0, slash), filename = path.slice(slash + 1);
        const { data: found, error: listError } = await supabase.storage.from('property-images').list(folder, { search: filename, limit: 1000 });
        if (listError || !found || found.some(entry => entry.name === filename)) {
          setMessage('Deletion is pending. Retry cleanup to remove the stored file.'); router.refresh(); return;
        }
      }
      const { error: finalError } = await supabase.rpc('finalize_property_image_deletion', { p_property_id: metadataId, p_image_id: image.id });
      setMessage(finalError ? 'The file was removed; cleanup is pending. Retry cleanup.' : 'Photo deleted.');
    } else {
      const index = activeImages.findIndex(item => item.id === image.id);
      const currentIds = activeImages.map(item => item.id);
      const desiredIds = [...currentIds];
      const cover = activeImages.find(item => item.is_cover)?.id ?? null;
      if (index < 0) return;
      const { error } = await supabase.rpc('set_property_image_order', { p_property_id: metadataId, p_expected_ids: currentIds, p_expected_cover: cover, p_image_ids: desiredIds, p_cover_id: kind === 'cover' ? image.id : cover });
      setMessage(error ? 'Photos changed or could not be updated. Reload the page and retry.' : kind === 'cover' ? 'Cover updated.' : 'Photo order updated.');
    }
    router.refresh();
    });
  };
  const upload = () => startTransition(async () => {
    if (dirty) { setMessage('Save or discard the photo order before uploading.'); return; }
    const supabase = createSupabaseBrowserClient();
    let completed = 0;
    for (const file of files) {
      const ext = types[file.type];
      if (!ext || file.size === 0 || file.size > 10 * 1024 * 1024) { setMessage('Use JPEG, PNG or WebP files up to 10 MB. Some files may already have been uploaded.'); router.refresh(); return; }
      const path = `${metadataId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('property-images').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) { setMessage(`Upload failed after ${completed} of ${files.length} images. Please retry the remaining images.`); router.refresh(); return; }
      const { error: insertError } = await supabase.rpc('register_property_image', { p_property_id: metadataId, p_storage_path: path, p_alt_text: file.name.slice(0, 200) });
      if (insertError) {
        setMessage('The upload may have succeeded but registration could not be confirmed. Reload before retrying; an administrator may need to reconcile unlinked storage files.');
        router.refresh(); return;
      }
      completed++; setFiles(files.slice(completed)); setMessage(`Uploaded ${completed} of ${files.length} images.`);
    }
    setFiles([]); setMessage(`Uploaded ${completed} images.`); router.refresh();
  });
  return <section className="panel" style={{ marginTop: 32 }}>
    <div className={styles.heading}><div><h2>Photos</h2><p>Show guests what makes this place special.</p></div><span>{activeImages.length} {activeImages.length === 1 ? 'photo' : 'photos'}</span></div>
    <div className={`${styles.dropzone} ${draggingFile ? styles.dropActive : ''}`} role="group" aria-label="Upload property photos" tabIndex={0} onClick={() => fileInput.current?.click()} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); fileInput.current?.click(); } }} onDragEnter={event => { event.preventDefault(); setDraggingFile(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDraggingFile(false); }} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); event.stopPropagation(); setDraggingFile(false); selectFiles(Array.from(event.dataTransfer.files)); }}>
      <div className={styles.uploadIcon}><ImagePlus size={25}/></div><strong>Upload property photos</strong><span>Drag and drop your photos here, or</span><button type="button" className={styles.browse} onClick={event => { event.stopPropagation(); fileInput.current?.click(); }}><Upload size={16}/> Browse files</button><small>JPEG, PNG or WebP · Maximum 10 MB per image</small>
      <input ref={fileInput} className={styles.fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => { selectFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }}/>
    </div>
    {files.length > 0 && <div className={styles.selection}><h3>{files.length} {files.length === 1 ? 'photo' : 'photos'} selected</h3><ul className={styles.previews}>{files.map((file, index) => <Preview key={`${file.name}-${index}`} file={file} onRemove={() => setFiles(current => current.filter((_, i) => i !== index))}/>)}</ul><button className="button" type="button" disabled={pending || dirty} onClick={upload}>{pending ? 'Uploading…' : `Upload ${files.length} ${files.length === 1 ? 'photo' : 'photos'}`}</button></div>}
    {(message || operation) && <p className={styles.status} role="status" aria-live="polite">{operation || message}</p>}
    {activeImages.length > 0 && <><div className={styles.galleryHeading}><h3>Property gallery</h3><p>Drag photos to change their order. Save the order when you are finished.</p></div><DndContext id={`photos-${metadataId}`} sensors={sensors} collisionDetection={closestCenter} onDragOver={({active, over}) => setDragTarget(over && active.id !== over.id ? {active:String(active.id), over:String(over.id)} : null)} onDragCancel={() => setDragTarget(null)} onDragEnd={onDragEnd}><SortableContext items={order} strategy={rectSortingStrategy}><div className={styles.grid}>{activeImages.map((image, index) => <PhotoCard key={image.id} image={image} index={index} count={activeImages.length} disabled={pending} membershipDisabled={dirty} indicator={dragTarget?.over === image.id ? (order.indexOf(dragTarget.active) < index ? 'after' : 'before') : null} action={updateImage}/>)}</div></SortableContext></DndContext><div className={styles.orderBar}><span>{dirty ? 'Unsaved photo order' : 'All photo changes saved'}</span><div><button type="button" disabled={!dirty || pending} onClick={() => { setOrder(savedImages.map(image => image.id)); setMessage(''); }}>Discard Changes</button><button className="button" type="button" disabled={!dirty || pending || hasConflict} onClick={saveOrder}>{pending && operation ? 'Saving photo order...' : 'Save Photo Order'}</button></div></div>{dirty && <p>Save or discard the order before uploading, deleting, or changing the cover photo.</p>}{hasConflict && <><p role="alert">The photo gallery was updated by another administrator. Refresh the gallery to continue.</p><button type="button" onClick={() => { if (dirty && !window.confirm('Refreshing will discard your unsaved photo order. Continue?')) return; setOrder(savedImages.map(image => image.id)); setConflict(false); setMessage(''); router.refresh(); }}>Refresh Gallery</button></>}</>}
    {images.filter(image => image.deletion_requested_at).map(image => <p key={image.id}>Deletion pending. <button type="button" disabled={pending || dirty} onClick={() => updateImage('delete', image)}>Retry cleanup</button></p>)}
    <p>To replace a photo, upload its replacement and delete the old photo.</p>
  </section>;
}
