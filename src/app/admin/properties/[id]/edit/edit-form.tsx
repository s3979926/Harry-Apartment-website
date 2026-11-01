'use client';

import { useActionState, useEffect, useState } from 'react';
import { saveProperty, type EditState } from './actions';

type Editable = { id:string; name:string; location:string; description:string; bedrooms:number; bathrooms:number };
export function EditForm({ property }: { property: Editable }) {
  const [dirty, setDirty] = useState(false);
  const [values, setValues] = useState({ name:property.name, location:property.location, description:property.description, bedrooms:String(property.bedrooms), bathrooms:String(property.bathrooms) });
  const [state, action, pending] = useActionState(async (previous: EditState, form: FormData) => {
    const result = await saveProperty(property.id, previous, form);
    if (result.success) setDirty(false);
    return result;
  }, {} as EditState);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const change = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setDirty(true);
    setValues(current => ({ ...current, [event.target.name]: event.target.value }));
  };
  return <form className="form" action={action}>
    <label>Property name<input name="name" value={values.name} onChange={change} maxLength={200} required/></label>
    <label>Public location<input name="location" value={values.location} onChange={change} maxLength={300} required/></label>
    <label>Description<textarea name="description" value={values.description} onChange={change} maxLength={10000} required/></label>
    <label>Bedrooms<input name="bedrooms" type="number" min="0" max="100" step="1" value={values.bedrooms} onChange={change} required/></label>
    <label>Bathrooms<input name="bathrooms" type="number" min="0" max="100" step="1" value={values.bathrooms} onChange={change} required/></label>
    <button className="button" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
    {state.error && <p className="notice" role="alert">{state.error}</p>}
    {state.success && <p className="notice" role="status">{state.success}</p>}
  </form>;
}
