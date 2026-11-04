import Link from 'next/link';
import { policies } from '@/lib/policies';
import styles from './policies.module.css';

export const metadata = { title: 'Policies & House Rules' };

const sections = [
  { id: 'check-in', title: 'Check-in & Check-out', items: policies.checkIn },
  { id: 'cleaning', title: 'Cleaning & Housekeeping', items: policies.cleaning },
  { id: 'house-rules', title: 'General House Rules', items: policies.rules },
  { id: 'facilities', title: 'Building Facilities', items: policies.facilities },
  { id: 'support', title: 'Additional Fees & Guest Support', items: policies.support },
];

export default function PoliciesPage() {
  return <main><div className="page-hero"><div className="wrap"><p className="eyebrow">HARISTEN LIVING</p><h1>Policies &amp; House Rules</h1><p>Everything you need to know for a comfortable, safe, and enjoyable stay with Haristen Living.</p></div></div>
    <div className={`wrap ${styles.layout}`}><nav className={styles.toc} aria-label="Policy sections"><h2>On this page</h2>{sections.map((section, i) => <a href={`#${section.id}`} key={section.id}><span>{String(i + 1).padStart(2, '0')}</span>{section.title}</a>)}</nav>
      <div>{sections.map((section, i) => <section id={section.id} className={styles.section} key={section.id}><div className={styles.heading}><span>{String(i + 1).padStart(2, '0')}</span><h2>{section.title}</h2></div><div className={styles.items}>{section.items.map(item => <div key={item.title}><h3>{item.title}</h3><p>{item.text}</p></div>)}</div></section>)}<div className={styles.contact}><h2>Questions about your stay?</h2><p>We are happy to help with special requests or questions about these policies.</p><Link className="text-link" href="/contact">Contact Haristen Living →</Link></div></div>
    </div></main>;
}
