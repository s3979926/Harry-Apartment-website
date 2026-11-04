import Link from 'next/link';
import { policies } from '@/lib/policies';
import styles from './property-policies.module.css';

export function PropertyCheckIn({ property }: { property: string }) {
  return <section className={styles.card}><h2>Check-in &amp; Check-out</h2><dl>{policies.checkIn.slice(0, 3).map(item => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl><p>{policies.checkInNote}</p><Link href={`/contact?property=${encodeURIComponent(property)}`}>Contact us for special requests →</Link></section>;
}

export function PropertyRules() {
  return <section className={styles.rules} aria-label="Stay policies"><details><summary>House Rules</summary><ul>{policies.rules.map(rule => <li key={rule.title}>{rule.summary}</li>)}</ul><Link href="/policies#house-rules">View Full House Rules →</Link></details><details><summary>Cleaning &amp; Housekeeping</summary>{policies.cleaning.map(item => <div key={item.title}><h3>{item.title}</h3><p>{item.text}</p></div>)}</details><Link className={styles.fullLink} href="/policies">Policies &amp; House Rules →</Link></section>;
}
