'use client';
import { useActionState } from 'react';
import { saveLocationDetails } from './location-action';

export function LocationForm({id,values}:{id:string;values:Record<string,unknown>}) {
  const [state,action,pending]=useActionState(saveLocationDetails.bind(null,id),{message:''});
  const text=(key:string)=>typeof values[key]==='string'?values[key] as string:'';
  return <form className="form panel" action={action} style={{marginTop:24}}><h2>Additional location details</h2><label>Short description (optional)<textarea name="short_description" defaultValue={text('short_description')} maxLength={500}/></label><label>City (optional)<input name="city" defaultValue={text('city')} maxLength={200}/></label><label>District (optional)<input name="district" defaultValue={text('district')} maxLength={200}/></label><label>Neighbourhood (optional)<input name="neighbourhood" defaultValue={text('neighbourhood')} maxLength={200}/></label><button className="button" disabled={pending}>{pending?'Saving…':'Save location details'}</button>{state.message && <p role="status">{state.message}</p>}</form>;
}
