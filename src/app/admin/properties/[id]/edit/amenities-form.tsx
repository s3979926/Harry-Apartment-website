'use client';

import { useState, useTransition } from 'react';
import { amenityGroups } from '@/lib/amenities';
import { saveAmenities } from './amenities-action';
import styles from '../../../admin.module.css';

export function AmenitiesForm({ propertyId, initial }: { propertyId: string; initial: string[] }) {
  const [selected, setSelected] = useState(initial);
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();
  return <section className="panel" style={{ marginTop: 32 }}>
    <h2>Amenities</h2>
    {Object.entries(amenityGroups).map(([group, options]) => <fieldset className={styles.amenityGroup} key={group}><legend>{group}</legend><div>{options.map(name => <label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={event => setSelected(current => event.target.checked ? [...current, name] : current.filter(item => item !== name))}/>{' '}{name}</label>)}</div></fieldset>)}
    <button className="button" type="button" disabled={pending} onClick={() => startTransition(async () => { const result = await saveAmenities(propertyId, selected); setMessage(result.error || result.success || ''); })}>{pending ? 'Saving…' : 'Save amenities'}</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
