'use client';

import { useState, useTransition } from 'react';
import { amenityGroups } from '@/lib/amenities';
import { saveAmenities, saveCombinedAmenities, loadAmenitySnapshot } from './amenities-action';
import { CustomAmenityEditor } from '@/components/custom-amenity-editor';
import { customAmenityCategories, type CustomAmenity } from '@/lib/custom-amenities';
import styles from '../../../admin.module.css';

export function AmenitiesForm({ propertyId, initial, initialCustom, initialRevision }: { propertyId: string; initial: string[]; initialCustom?: CustomAmenity[]; initialRevision?: number }) {
  const [selected, setSelected] = useState(initial);
  const [custom, setCustom] = useState<CustomAmenity[]>(initialCustom ?? []);
  const [revision, setRevision] = useState(initialRevision);
  const [conflict, setConflict] = useState(false);
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();
  return <section className="panel" style={{ marginTop: 32 }}>
    <h2>Amenities</h2>
    {Object.entries(amenityGroups).map(([group, options]) => <fieldset className={styles.amenityGroup} key={group}><legend>{group}</legend><div>{options.map(name => <label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={event => setSelected(current => event.target.checked ? [...current, name] : current.filter(item => item !== name))}/>{' '}{name}</label>)}</div>{revision !== undefined && customAmenityCategories.includes(group as typeof customAmenityCategories[number]) && <CustomAmenityEditor category={group as typeof customAmenityCategories[number]} items={custom} onChange={setCustom}/>}</fieldset>)}
    <button className="button" type="button" disabled={pending || conflict} onClick={() => startTransition(async () => { const result = revision === undefined ? await saveAmenities(propertyId, selected) : await saveCombinedAmenities(propertyId, selected.filter(name=>Object.values(amenityGroups).flat().includes(name)), custom, revision); setMessage(result.error || result.success || ''); if ('revision' in result && typeof result.revision === 'number') setRevision(result.revision); if ('conflict' in result && result.conflict) setConflict(true); })}>{pending ? 'Saving…' : 'Save amenities'}</button>
    {conflict && <button type="button" disabled={pending} onClick={()=>{if (!window.confirm('Refreshing will discard your unsaved amenity changes. Continue?')) return; startTransition(async()=>{const result=await loadAmenitySnapshot(propertyId); if(result.error){setMessage(result.error);return;} setSelected(result.selected ?? []); setCustom(result.custom ?? []); setRevision(result.revision);setConflict(false);setMessage('Amenities refreshed.');});}}>Refresh amenities</button>}
    {message && <p role="status">{message}</p>}
  </section>;
}
