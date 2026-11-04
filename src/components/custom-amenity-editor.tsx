'use client';

import { useRef, useState } from 'react';
import { customAmenityNameLimit, type CustomAmenity, type CustomAmenityCategory } from '@/lib/custom-amenities';
import styles from '@/app/admin/admin.module.css';

export function CustomAmenityEditor({ category, items, onChange }: {
  category: CustomAmenityCategory;
  items: CustomAmenity[];
  onChange: (items: CustomAmenity[]) => void;
}) {
  const [expanded, setExpanded] = useState(items.some(item => item.category === category));
  const focusNew = useRef(false);
  const entries = items.map((item, index) => ({ item, index })).filter(({ item }) => item.category === category);
  function addRow() {
    focusNew.current = true;
    onChange([...items, { category, name: '' }]);
  }
  return <div className={styles.customEditor}>
    <label><input type="checkbox" checked={expanded} onChange={event => {
      setExpanded(event.target.checked);
      if (event.target.checked && entries.length === 0) addRow();
    }}/> Others</label>
    {expanded && <div className={styles.customFields}>
      <p>Add amenities specific to this property.</p>
      {entries.map(({ item, index }, row) => <div key={index} className={styles.customRow}>
        <input aria-label={`${category} custom amenity ${row + 1}`} placeholder="Enter an amenity" value={item.name} maxLength={customAmenityNameLimit}
          ref={element => { if (element && row === entries.length - 1 && focusNew.current) { element.focus(); focusNew.current = false; } }}
          onChange={event => onChange(items.map((entry, i) => i === index ? { ...entry, name: event.target.value } : entry))}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addRow(); } }}/>
        <button type="button" className={styles.customRemove} aria-label={`Remove ${category} custom amenity ${row + 1}`} onClick={() => onChange(items.filter((_, i) => i !== index))}>×</button>
      </div>)}
      <button type="button" className={styles.customAdd} onClick={addRow}>+ Add another amenity</button>
    </div>}
  </div>;
}
