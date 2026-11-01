'use client';
import { useActionState, useState } from 'react';
import { createProperty } from './actions';

export function CreateForm(){
  const [state,action,pending]=useActionState(createProperty,{});
  const [slug,setSlug]=useState('');
  const [edited,setEdited]=useState(false);
  return <form className="form" action={action}>
    <label>Property name<input name="name" maxLength={200} required onChange={event=>{if(!edited)setSlug(event.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));}}/></label>
    <label>URL slug<input name="slug" value={slug} onChange={event=>{setEdited(true);setSlug(event.target.value);}} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={150} placeholder="e.g. city-apartment" required/></label>
    <label>Public location (required before publishing)<input name="location" maxLength={300}/></label>
    <label>Description (optional)<textarea name="description" maxLength={10000}/></label>
    <label>Bedrooms (optional)<input name="bedrooms" type="number" min="0" max="100" step="1"/></label>
    <label>Bathrooms (optional)<input name="bathrooms" type="number" min="0" max="100" step="1"/></label>
    <p>New properties are saved as drafts. Add photos after creating the property.</p>
    <button className="button" disabled={pending}>{pending?'Saving…':'Create draft'}</button>
    {state.error && <p className="notice" role="alert">{state.error}</p>}
  </form>;
}
