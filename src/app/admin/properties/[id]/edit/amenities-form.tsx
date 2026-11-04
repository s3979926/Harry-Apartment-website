'use client';

import { useEffect, useState, useTransition } from 'react';
import { amenityGroups } from '@/lib/amenities';
import { saveAmenities, saveCombinedAmenities, loadAmenitySnapshot } from './amenities-action';
import { CustomAmenityEditor } from '@/components/custom-amenity-editor';
import { customAmenityCategories, validateCustomAmenities, type CustomAmenity } from '@/lib/custom-amenities';
import styles from '../../../admin.module.css';

export function AmenitiesForm({ propertyId, initial, initialCustom }: { propertyId: string; initial: string[]; initialCustom?: CustomAmenity[] }) {
  const [selected, setSelected] = useState(initial);
  const [custom, setCustom] = useState<CustomAmenity[]>(initialCustom ?? []);
  const [originalCustom, setOriginalCustom] = useState<CustomAmenity[]>(initialCustom ?? []);
  const [conflict, setConflict] = useState(false);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(() => JSON.stringify({selected:initial,custom:initialCustom ?? []}));
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify({selected,custom}) !== saved;
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const onClick = (event: MouseEvent) => {
      if (!dirty || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (link instanceof HTMLAnchorElement && link.target !== '_blank' && !window.confirm('Leave this page and discard unsaved amenity changes?')) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener('beforeunload', beforeUnload); document.addEventListener('click', onClick, true);
    return () => { window.removeEventListener('beforeunload', beforeUnload); document.removeEventListener('click', onClick, true); };
  }, [dirty]);
  return <section className="panel" style={{ marginTop: 32 }}>
    <h2>Amenities</h2>
    {Object.entries(amenityGroups).map(([group, options]) => <fieldset className={styles.amenityGroup} key={group}><legend>{group}</legend><div>{options.map(name => <label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={event => setSelected(current => event.target.checked ? [...current, name] : current.filter(item => item !== name))}/>{' '}{name}</label>)}</div>{initialCustom !== undefined && customAmenityCategories.includes(group as typeof customAmenityCategories[number]) && <CustomAmenityEditor category={group as typeof customAmenityCategories[number]} items={custom} onChange={setCustom}/>}</fieldset>)}
    <button className="button" type="button" disabled={pending || conflict} onClick={() => startTransition(async () => { const checked = validateCustomAmenities(custom.filter(item => item.name.trim())); if (checked.error) { setMessage(checked.error); return; } const result = initialCustom === undefined ? await saveAmenities(propertyId, selected) : await saveCombinedAmenities(propertyId, selected.filter(name=>Object.values(amenityGroups).flat().includes(name)), checked.items, originalCustom); setMessage(result.error || result.success || ''); if (result.success) {setSaved(JSON.stringify({selected,custom}));setOriginalCustom(checked.items);} else if(result.error && initialCustom !== undefined) setConflict(true); })}>{pending ? 'Saving...' : 'Save amenities'}</button>
    {conflict && <button type="button" disabled={pending} onClick={()=>{if (!window.confirm('Refreshing will discard your unsaved amenity changes. Continue?')) return; startTransition(async()=>{const result=await loadAmenitySnapshot(propertyId); if(result.error){setMessage(result.error);return;} const nextSelected=result.selected ?? [], nextCustom=result.custom ?? []; setSelected(nextSelected); setCustom(nextCustom); setOriginalCustom(nextCustom); setSaved(JSON.stringify({selected:nextSelected,custom:nextCustom})); setConflict(false);setMessage('Amenities refreshed.');});}}>Refresh amenities</button>}
    {message && <p role="status">{message}</p>}
  </section>;
}
