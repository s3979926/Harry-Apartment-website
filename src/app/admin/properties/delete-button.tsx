'use client';
import { deleteProperty } from './actions';

export function DeleteButton({id,name}:{id:string;name:string}){
  return <form action={deleteProperty} onSubmit={event=>{if(!window.confirm(`Permanently delete “${name}”? Related metadata and amenities will also be removed. This cannot be undone.`)) event.preventDefault();}}>
    <input type="hidden" name="id" value={id}/><button className="button" type="submit">Delete</button>
  </form>;
}
