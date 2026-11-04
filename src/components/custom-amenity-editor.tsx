'use client';

import { useState } from 'react';
import { customAmenityNameLimit, validateCustomAmenities, type CustomAmenity, type CustomAmenityCategory } from '@/lib/custom-amenities';

/** Controlled editor shared by property creation and editing. */
export function CustomAmenityEditor({ category, items, onChange }: {
  category: CustomAmenityCategory;
  items: CustomAmenity[];
  onChange: (items: CustomAmenity[]) => void;
}) {
  const [expanded, setExpanded] = useState(items.some(item => item.category === category));
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const entries = items.map((item, index) => ({ item, index })).filter(({ item }) => item.category === category);
  function update(next: CustomAmenity[]) {
    const result = validateCustomAmenities(next);
    if (result.error) { setError(result.error); return; }
    onChange(result.items);
    setError('');
  }
  return <div>
    <label><input type="checkbox" checked={expanded} onChange={event => setExpanded(event.target.checked)}/> Others</label>
    {expanded && <div>
      <p>Custom amenities for this property</p>
      {entries.map(({ item, index }) => <div key={index} style={{display:'flex',gap:8,alignItems:'center',marginBottom:8}}>
        <input aria-label={`Rename ${item.name}`} value={item.name} maxLength={customAmenityNameLimit} onChange={event => onChange(items.map((entry,i)=>i===index?{...entry,name:event.target.value}:entry))}/>
        <button type="button" onClick={()=>{onChange(items.filter((_,i)=>i!==index));setError('');}}>Remove</button>
      </div>)}
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        <input aria-label={`Add custom amenity to ${category}`} value={input} maxLength={customAmenityNameLimit} onChange={event=>setInput(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();const result=validateCustomAmenities([...items,{category,name:input}]);if(result.error){setError(result.error);return;}update(result.items);setInput('');}}}/>
        <button type="button" onClick={()=>{const result=validateCustomAmenities([...items,{category,name:input}]);if(result.error){setError(result.error);return;}update(result.items);setInput('');}}>Add amenity</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>}
  </div>;
}
