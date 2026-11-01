'use client';

import { useEffect, useState, useTransition } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

type ImageRow = { id: string; storage_path: string; position: number | null; is_cover: boolean; deletion_requested_at: string | null };
const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!types[file.type] || file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setUrl(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
    return () => { reader.onload = null; reader.abort(); };
  }, [file]);
  return <li>{url && <img src={url} alt="" style={{ width: 100, height: 75, objectFit: 'cover' }}/>} {file.name}</li>;
}

export function ImagesForm({ metadataId, images }: { metadataId: string; images: ImageRow[] }) {
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const activeImages = images.filter(image => !image.deletion_requested_at);
  const updateImage = (kind: 'cover' | 'up' | 'down' | 'delete', image: ImageRow) => startTransition(async () => {
    const supabase = createSupabaseBrowserClient();
    if (kind === 'delete') {
      if (!image.deletion_requested_at && !window.confirm('Delete this photograph? This cannot be undone.')) return;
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
      if (kind !== 'cover') {
        const target = index + (kind === 'up' ? -1 : 1);
        if (index < 0 || target < 0 || target >= desiredIds.length) return;
        [desiredIds[index], desiredIds[target]] = [desiredIds[target], desiredIds[index]];
      }
      const { error } = await supabase.rpc('set_property_image_order', { p_property_id: metadataId, p_expected_ids: currentIds, p_expected_cover: cover, p_image_ids: desiredIds, p_cover_id: kind === 'cover' ? image.id : cover });
      setMessage(error ? 'Photos changed or could not be updated. Reload the page and retry.' : kind === 'cover' ? 'Cover updated.' : 'Photo order updated.');
    }
    router.refresh();
  });
  const upload = () => startTransition(async () => {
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
  return <section className="panel" style={{ marginTop: 32 }} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); setFiles(Array.from(event.dataTransfer.files)); }}>
    <h2>Photos</h2><p>Drop JPEG, PNG or WebP images here, or choose files. Maximum 10 MB per image.</p>
    <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => setFiles(Array.from(event.target.files ?? []))}/>
    {files.length > 0 && <ul>{files.map((file, index) => <Preview key={`${file.name}-${index}`} file={file}/>)}</ul>}
    <button className="button" type="button" disabled={pending || files.length === 0} onClick={upload}>{pending ? 'Uploading…' : 'Upload photos'}</button>
    {message && <p role="status">{message}</p>}
    <div className="property-grid">{activeImages.map((image, index) => <div key={image.id}><img src={`/property-images/${image.id}`} alt="Uploaded property photo" style={{ width: '100%', height: 140, objectFit: 'cover' }}/>{image.is_cover && <p>Cover</p>}<div className="button-row"><button type="button" disabled={pending || image.is_cover} onClick={() => updateImage('cover', image)}>Set cover</button><button type="button" disabled={pending || index === 0} onClick={() => updateImage('up', image)}>Move up</button><button type="button" disabled={pending || index === activeImages.length - 1} onClick={() => updateImage('down', image)}>Move down</button><button type="button" disabled={pending} onClick={() => updateImage('delete', image)}>Delete</button></div></div>)}</div>
    {images.filter(image => image.deletion_requested_at).map(image => <p key={image.id}>Deletion pending. <button type="button" disabled={pending} onClick={() => updateImage('delete', image)}>Retry cleanup</button></p>)}
    <p>To replace a photo, upload its replacement and delete the old photo.</p>
  </section>;
}
