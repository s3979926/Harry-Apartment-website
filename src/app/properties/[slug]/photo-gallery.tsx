'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import styles from './property-detail.module.css';

export function PhotoGallery({ images, name, demo }: { images: string[]; name: string; demo: boolean }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const previousOverflow = useRef('');
  const isOpen = useRef(false);
  useEffect(() => () => { if (isOpen.current) document.body.style.overflow = previousOverflow.current; }, []);
  const closeViewer = () => { dialog.current?.close(); document.body.style.overflow = previousOverflow.current; isOpen.current = false; opener.current?.focus(); };
  const touch = useRef<number | null>(null);
  const move = (direction: number) => setIndex(current => (current + direction + images.length) % images.length);
  const swipeStart = (event: React.TouchEvent) => { touch.current = event.touches[0]?.clientX ?? null; };
  const swipeEnd = (event: React.TouchEvent) => { const end = event.changedTouches[0]?.clientX; if (touch.current !== null && end !== undefined && Math.abs(end - touch.current) > 50 && images.length > 1) move(end < touch.current ? 1 : -1); touch.current = null; };
  const controls = images.length > 1 && <><button type="button" className={`${styles.arrow} ${styles.prev}`} aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft/></button><button type="button" className={`${styles.arrow} ${styles.next}`} aria-label="Next photo" onClick={() => move(1)}><ChevronRight/></button></>;
  return <div className={styles.gallery}>
    <div className={styles.viewer} onTouchStart={swipeStart} onTouchEnd={swipeEnd}>
      <button ref={opener} className={styles.mainPhoto} type="button" onClick={() => { if (!dialog.current) return; previousOverflow.current = document.body.style.overflow; dialog.current.showModal(); isOpen.current = true; document.body.style.overflow = 'hidden'; }} aria-label="Open photo fullscreen"><img src={images[index]} alt={`${name}, photo ${index + 1}`}/><span className={styles.expand}><Expand size={16}/> View photo</span></button>
      {controls}<span className={styles.counter}>{index + 1} / {images.length}</span>
    </div>
    {demo && <p className={styles.demo}>Demonstration image, not a photograph of this property.</p>}
    {images.length > 1 && <div className={styles.thumbnails} aria-label="Choose a photograph">{images.map((image, i) => <button type="button" key={image} aria-label={`Show photo ${i + 1}`} aria-current={i === index ? 'true' : undefined} className={i === index ? styles.selected : ''} onClick={() => setIndex(i)}><img src={image} alt="" loading="lazy"/></button>)}</div>}
    <dialog ref={dialog} className={styles.dialog} aria-label={`${name} photo gallery`} onClose={() => { document.body.style.overflow = previousOverflow.current; isOpen.current = false; opener.current?.focus(); }} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeViewer(); } if (event.key === 'ArrowRight' && images.length > 1) move(1); if (event.key === 'ArrowLeft' && images.length > 1) move(-1); }}><div className={styles.fullscreen} onTouchStart={swipeStart} onTouchEnd={swipeEnd}><button className={styles.close} type="button" onClick={closeViewer} aria-label="Close photo viewer"><X/></button><img src={images[index]} alt={`${name}, photo ${index + 1}`}/>{controls}<span className={styles.counter}>{index + 1} / {images.length}</span></div></dialog>
  </div>;
}
