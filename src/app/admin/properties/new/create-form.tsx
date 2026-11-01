'use client';
import { useActionState } from 'react';
import { createProperty } from './actions';

export function CreateForm(){
  const [state,action,pending]=useActionState(createProperty,{});
  return <form className="form" action={action}>
    <label>Property name<input name="name" maxLength={200} required/></label>
    <label>URL slug<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={150} placeholder="e.g. city-apartment" required/></label>
    <label>Public location<input name="location" maxLength={300} required/></label>
    <label>Description<textarea name="description" maxLength={10000} required/></label>
    <label>Bedrooms<input name="bedrooms" type="number" min="0" max="100" step="1" required/></label>
    <label>Bathrooms<input name="bathrooms" type="number" min="0" max="100" step="1" required/></label>
    <p>New properties are saved as drafts. A placeholder image is used until photos are supported.</p>
    <button className="button" disabled={pending}>{pending?'Saving…':'Create draft'}</button>
    {state.error && <p className="notice" role="alert">{state.error}</p>}
  </form>;
}
