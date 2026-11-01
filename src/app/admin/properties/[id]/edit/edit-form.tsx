'use client';

import { useActionState, useEffect, useState } from 'react';
import { saveProperty, type EditState } from './actions';

type Editable = { id:string; name:string; location:string | null; description:string | null; bedrooms:number | null; bathrooms:number | null };
export function EditForm({ property }: { property: Editable }) {
  const [dirty, setDirty] = useState(false);
  const [values, setValues] = useState({ name:property.name, location:property.location ?? '', description:property.description ?? '', bedrooms:property.bedrooms?.toString() ?? '', bathrooms:property.bathrooms?.toString() ?? '' });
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
    <label>Public location (required before publishing)<input name="location" value={values.location} onChange={change} maxLength={300}/></label>
    <label>Description (optional)<textarea name="description" value={values.description} onChange={change} maxLength={10000}/></label>
    <label>Bedrooms (optional)<input name="bedrooms" type="number" min="0" max="100" step="1" value={values.bedrooms} onChange={change}/></label>
    <label>Bathrooms (optional)<input name="bathrooms" type="number" min="0" max="100" step="1" value={values.bathrooms} onChange={change}/></label>
    <button className="button" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
    {state.error && <p className="notice" role="alert">{state.error}</p>}
    {state.success && <p className="notice" role="status">{state.success}</p>}
  </form>;
}
