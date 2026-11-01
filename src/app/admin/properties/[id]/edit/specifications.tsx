'use client';

import { useActionState } from 'react';
import { saveSpecifications } from './specifications-action';

const fields = [
  ['beds', 'Beds', '1'], ['max_guests', 'Guest capacity', '1'], ['size_sqm', 'Size (m²)', '0.01'],
  ['floor_number', 'Floor number', '1'], ['living_rooms', 'Living rooms', '1'],
  ['kitchens', 'Kitchens', '1'], ['balconies', 'Balconies', '1'],
] as const;

export function Specifications({ id, values }: { id: string; values: Record<string, number | null> }) {
  const [state, action, pending] = useActionState(saveSpecifications.bind(null, id), { message: '' });
  return <form className="form panel" action={action} style={{ marginTop: 32 }}><h2>Additional specifications</h2>
    {fields.map(([name, label, step]) => <label key={name}>{label} (optional)<input name={name} type="number" step={step} min={name === 'floor_number' ? undefined : name === 'size_sqm' ? '0.01' : name === 'max_guests' ? '1' : '0'} defaultValue={values[name] ?? ''}/></label>)}
    <button className="button" disabled={pending}>{pending ? 'Saving…' : 'Save specifications'}</button>
    {state.message && <p role="status">{state.message}</p>}
  </form>;
}
