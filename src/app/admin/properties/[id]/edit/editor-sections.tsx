'use client';
import { useState } from 'react';
import styles from '../../../admin.module.css';

export function EditorSections({ basic, details, amenities, photos, publishing }: { basic: React.ReactNode; details: React.ReactNode; amenities: React.ReactNode; photos: React.ReactNode; publishing: React.ReactNode }) {
  const [selected,setSelected] = useState('basic');
  const tabs = [['basic','Basic information',basic],['details','Property details',details],['amenities','Amenities',amenities],['photos','Photos',photos],['publishing','Publishing',publishing]] as const;
  return <><nav className={styles.tabs} aria-label="Property sections">{tabs.map(([id,label])=><button key={id} type="button" aria-current={selected===id?'page':undefined} className={selected===id?styles.tabActive:''} onClick={()=>setSelected(id)}>{label}</button>)}</nav>{tabs.map(([id,,content])=><section key={id} hidden={selected!==id} aria-label={id}>{content}</section>)}</>;
}
