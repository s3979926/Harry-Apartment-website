'use client';

import { useActionState, useEffect, useState } from 'react';
import { saveProperty, type EditState, type PropertySnapshot } from './actions';
import styles from '../../../admin.module.css';

type Editable = { id:string; name:string; location:string | null; description:string | null; bedrooms:number | null; bathrooms:number | null; features:string[] };
export function EditForm({ property }: { property: Editable }) {
  const [dirty, setDirty] = useState(false);
  const [values, setValues] = useState({ name:property.name, location:property.location ?? '', description:property.description ?? '', features:property.features.join('\n'), bedrooms:property.bedrooms?.toString() ?? '', bathrooms:property.bathrooms?.toString() ?? '' });
  const [savedValues,setSavedValues] = useState(values);
  const [snapshot, setSnapshot] = useState<PropertySnapshot>({ name: property.name, location: property.location, description: property.description, bedrooms: property.bedrooms, bathrooms: property.bathrooms, features: property.features });
  const [state, action, pending] = useActionState(async (previous: EditState, form: FormData) => {
    const result = await saveProperty(property.id, snapshot, previous, form);
    if (result.saved) { setSnapshot(result.saved); setSavedValues(values); setDirty(false); }
    return result;
  }, {} as EditState);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const warnLink = (event: MouseEvent) => { const target=event.target as Element | null; const link=target?.closest('a[href]'); if (dirty && link && !window.confirm('You have unsaved changes. Leave without saving?')) { event.preventDefault(); event.stopPropagation(); } };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click',warnLink,true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click',warnLink,true); };
  }, [dirty]);
  const change = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...values, [event.target.name]: event.target.value };
    setDirty(Object.keys(savedValues).some(key => next[key as keyof typeof next] !== savedValues[key as keyof typeof savedValues]));
    setValues(next);
  };
  return <form className="form" action={action}>
    <fieldset disabled={pending} style={{border:0, padding:0, margin:0, display:'grid', gap:'inherit'}}>
    <label>Property name<input name="name" value={values.name} onChange={change} maxLength={200} required/></label>
    <label>Public location (required before publishing)<input name="location" value={values.location} onChange={change} maxLength={300}/></label>
    <label>Description (optional)<textarea name="description" value={values.description} onChange={change} maxLength={10000}/></label>
    <label>Property highlights (optional)<textarea name="features" value={values.features} onChange={change} maxLength={10000}/></label>
    <label>Bedrooms (optional)<input name="bedrooms" type="number" min="0" max="100" step="1" value={values.bedrooms} onChange={change}/></label>
    <label>Bathrooms (optional)<input name="bathrooms" type="number" min="0" max="100" step="1" value={values.bathrooms} onChange={change}/></label>
    </fieldset>
    <div className={styles.saveBar}><span>{pending ? 'Saving…' : dirty ? 'Unsaved changes' : 'All changes saved'}</span><div><button type="button" disabled={!dirty || pending} onClick={()=>{setValues(savedValues);setDirty(false);}}>Discard</button> <button className="button" disabled={pending || !dirty}>{pending ? 'Saving…' : 'Save changes'}</button></div></div>
    {state.error && <p className="notice" role="alert">{state.error}</p>}
    {state.success && <p className="notice" role="status">{state.success}</p>}
  </form>;
}
