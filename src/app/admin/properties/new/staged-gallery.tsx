'use client';

import { useRef, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Star, Trash2, Upload } from 'lucide-react';
import styles from '../[id]/edit/images-form.module.css';

export type StagedPhoto = { id: string; file: File; url: string };

function Card({ photo, index, count, cover, disabled, indicator, onCover, onMove, onRemove }: { photo: StagedPhoto; index: number; count: number; cover: boolean; disabled: boolean; indicator: 'before' | 'after' | null; onCover: () => void; onMove: (direction: number) => void; onRemove: () => void }) {
  const {attributes,listeners,setNodeRef,setActivatorNodeRef,transform,transition,isDragging}=useSortable({id:photo.id,disabled});
  return <article ref={setNodeRef} className={`${styles.card} ${cover ? styles.cover : ''} ${isDragging ? styles.dragging : ''} ${indicator==='before' ? styles.insertBefore : indicator==='after' ? styles.insertAfter : ''}`} style={{transform:CSS.Transform.toString(transform),transition}}>
    <div className={styles.photo}><img src={photo.url} alt={`Selected photo ${index+1}`}/>{cover && <span className={styles.badge}><Star size={13} fill="currentColor"/> Cover Photo</span>}<button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} className={styles.handle} aria-label={`Drag photo ${index+1} to reorder`}><GripVertical size={19}/></button></div>
    <div className={styles.cardActions}><button type="button" className={styles.coverButton} disabled={disabled || cover} onClick={onCover}><Star size={15}/>{cover ? 'Cover photo' : 'Set as cover'}</button><div className={styles.iconGroup}><button type="button" disabled={disabled || index===0} onClick={()=>onMove(-1)} aria-label={`Move photo ${index+1} up`}><ArrowUp size={17}/></button><button type="button" disabled={disabled || index===count-1} onClick={()=>onMove(1)} aria-label={`Move photo ${index+1} down`}><ArrowDown size={17}/></button><button type="button" disabled={disabled} onClick={onRemove} aria-label={`Remove photo ${index+1}`}><Trash2 size={17}/></button></div></div>
  </article>;
}

export function StagedGallery({photos,cover,disabled,message,onAdd,onChange,onCover,onRemove}: {photos:StagedPhoto[];cover:string|null;disabled:boolean;message:string;onAdd:(files:File[])=>void;onChange:(photos:StagedPhoto[])=>void;onCover:(id:string)=>void;onRemove:(photo:StagedPhoto)=>void}) {
  const input=useRef<HTMLInputElement>(null);
  const [draggingFile,setDraggingFile]=useState(false);
  const [dragTarget,setDragTarget]=useState<{active:string;over:string}|null>(null);
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
  const move=(from:number,to:number)=>{if(from>=0 && to>=0 && to<photos.length)onChange(arrayMove(photos,from,to));};
  const end=({active,over}:DragEndEvent)=>{setDragTarget(null);if(over && active.id!==over.id)move(photos.findIndex(photo=>photo.id===active.id),photos.findIndex(photo=>photo.id===over.id));};
  return <section className="panel" style={{marginTop:32}}><div className={styles.heading}><div><h2>Photos</h2><p>Show guests what makes this place special.</p></div><span>{photos.length} {photos.length===1?'photo':'photos'}</span></div>
    <div className={`${styles.dropzone} ${draggingFile?styles.dropActive:''}`} role="group" aria-label="Select property photos" tabIndex={disabled?-1:0} onClick={()=>{if(!disabled)input.current?.click();}} onKeyDown={event=>{if(!disabled && event.target===event.currentTarget && (event.key==='Enter'||event.key===' ')){event.preventDefault();input.current?.click();}}} onDragEnter={event=>{event.preventDefault();if(!disabled)setDraggingFile(true);}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setDraggingFile(false);}} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();event.stopPropagation();setDraggingFile(false);if(!disabled)onAdd(Array.from(event.dataTransfer.files));}}>
      <div className={styles.uploadIcon}><ImagePlus size={25}/></div><strong>Upload property photos</strong><span>Drag and drop your photos here, or</span><button type="button" className={styles.browse} disabled={disabled} onClick={event=>{event.stopPropagation();input.current?.click();}}><Upload size={16}/> Browse files</button><small>JPEG, PNG or WebP · Maximum 10 MB per image</small><input ref={input} className={styles.fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={event=>{onAdd(Array.from(event.target.files ?? []));event.target.value='';}}/>
    </div><p>Photos stay on this device until you create the property.</p>{message && <p className={styles.status} role="alert">{message}</p>}
    {photos.length>0 && <><div className={styles.galleryHeading}><h3>Property gallery</h3><p>Drag photos to change their order.</p></div><DndContext sensors={sensors} collisionDetection={closestCenter} onDragOver={({active,over})=>setDragTarget(over && active.id!==over.id?{active:String(active.id),over:String(over.id)}:null)} onDragCancel={()=>setDragTarget(null)} onDragEnd={end}><SortableContext items={photos.map(photo=>photo.id)} strategy={rectSortingStrategy}><div className={styles.grid}>{photos.map((photo,index)=><Card key={photo.id} photo={photo} index={index} count={photos.length} cover={cover===photo.id} disabled={disabled} indicator={dragTarget?.over===photo.id ? (photos.findIndex(item=>item.id===dragTarget.active)<index?'after':'before') : null} onCover={()=>onCover(photo.id)} onMove={direction=>move(index,index+direction)} onRemove={()=>onRemove(photo)}/>)}</div></SortableContext></DndContext></>}
  </section>;
}
